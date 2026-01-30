import json
import sys
import pandas as pd
import numpy as np

# ============================================================
# RECEBENDO ARQUIVO JSON DO NODE
# ============================================================

input_path = sys.argv[1]

with open(input_path, "r") as f:
    payload = json.load(f)

annual_load_demand = payload["annual_load_demand"]
heures_creuses_daily_indices = payload["heures_creuses"]
selected_puissance_option = payload.get("puissance", "all")

# ============================================================
# SEU CÓDIGO (INALTERADO NA LÓGICA)
# ============================================================

def schedule_edf_tempo(datetimes):
    h = datetimes.hour.values
    hc = (h >= 22) | (h < 6)
    hp = ~hc
    return {"hp": hp, "hc": hc}

def schedule_hp_hc(datetimes, hc_hours_ranges):
    h = datetimes.hour.values
    hc_mask = np.zeros(len(h), dtype=bool)
    for start, end in hc_hours_ranges:
        if start < end:
            hc_mask |= (h >= start) & (h < end)
        else:
            hc_mask |= (h >= start) | (h < end)
    return {"hp": ~hc_mask, "hc": hc_mask}

def rank_offers(load_demand_annual, heures_creuses_daily_profile, selected_puissance_kva='all'):

    datetimes = pd.date_range("2025-01-01", periods=len(load_demand_annual), freq="h")
    load_demand_annual = np.array(load_demand_annual)

    df_offers = pd.read_csv(
        "tarifas_energia.csv",
        encoding="latin1",
        sep=";",
        decimal=",",
        engine="python"
    )

    df_offers.columns = df_offers.columns.str.strip().str.lower()

    results = []

    for _, offer in df_offers.iterrows():
        schedule = schedule_hp_hc(
            datetimes,
            [(h, h+1) for h in heures_creuses_daily_profile]
        )

        hp_kwh = load_demand_annual[schedule["hp"]].sum()
        hc_kwh = load_demand_annual[schedule["hc"]].sum()

        cost = (
            hp_kwh * offer.get("price_hp_eur_kwh", 0) +
            hc_kwh * offer.get("price_hc_eur_kwh", 0) +
            offer.get("subscription_monthly_eur", 0)
        )

        results.append({
            "fournisseur": offer.get("fournisseur"),
            "offre": offer.get("offre"),
            "hp_kwh": round(float(hp_kwh), 2),
            "hc_kwh": round(float(hc_kwh), 2),
            "annual_cost": round(float(cost), 2)
        })

    df = pd.DataFrame(results).sort_values("annual_cost")

    return df


# ============================================================
# EXECUÇÃO FINAL
# ============================================================

df_result = rank_offers(
    annual_load_demand,
    heures_creuses_daily_indices,
    selected_puissance_option
)

# 🔴 ÚNICA SAÍDA QUE IMPORTA
print(df_result.to_json(orient="records"))
