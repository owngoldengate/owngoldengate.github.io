"""Build the small JSON file the three charts read, from Our World in Data's owid-energy-data.csv."""
import json, sys
import pandas as pd

src, out = sys.argv[1], sys.argv[2]
d = pd.read_csv(src)
countries = d[d.iso_code.notna() & ~d.iso_code.fillna("").str.startswith("OWID")]

# ---- Chart 1: primary energy mix (TWh), World + selectable countries, 1965-2024
SRC = {"Coal": ["coal_consumption"], "Oil": ["oil_consumption"], "Gas": ["gas_consumption"],
       "Nuclear": ["nuclear_consumption"], "Hydro": ["hydro_consumption"], "Wind": ["wind_consumption"],
       "Solar": ["solar_consumption"], "Other renewables": ["biofuel_consumption", "other_renewable_consumption"]}
cols = [c for v in SRC.values() for c in v]
mix_places = ["World", "United States", "China", "India", "European Union (27)", "Germany", "United Kingdom",
              "France", "Japan", "Brazil", "Canada", "Australia", "South Africa", "Norway", "Denmark", "Spain"]
mix = {}
for p in mix_places:
    s = d[(d.country == p) & d.year.between(1965, 2024)].set_index("year")[cols]
    s = s.dropna(how="all")
    rows = []
    for y, r in s.iterrows():
        if r[["coal_consumption", "oil_consumption", "gas_consumption"]].isna().any():
            continue
        rows.append([int(y)] + [round(float(r[v].fillna(0).sum()), 1) for v in SRC.values()])
    mix[p] = rows
    print(p, len(rows), rows[0][0] if rows else None, rows[-1][0] if rows else None)

# ---- Chart 2: renewables share of electricity, 30 largest power systems, 2000-2024
big = countries[countries.year == 2024].nlargest(30, "electricity_generation").country.tolist()
heat = {}
for c in big:
    s = countries[(countries.country == c) & countries.year.between(2000, 2024)].set_index("year")["renewables_share_elec"]
    heat[c] = [None if pd.isna(s.get(y)) else round(float(s.get(y)), 1) for y in range(2000, 2025)]
missing = sum(v is None for vals in heat.values() for v in vals)
print("heat countries", len(heat), "missing cells", missing)

# ---- Chart 3: renewables share vs electricity per person, sized by generation, 2000-2024
pts = {}
sel = countries[countries.year.between(2000, 2024)]
keep = countries[(countries.year == 2024) & (countries.electricity_generation >= 5)].country
for c in keep:
    s = sel[sel.country == c].set_index("year")
    rows = []
    for y in range(2000, 2025):
        if y in s.index:
            r = s.loc[y]
            if pd.notna(r.renewables_share_elec) and pd.notna(r.per_capita_electricity) and pd.notna(r.electricity_generation) and r.per_capita_electricity > 0:
                rows.append([y, round(float(r.renewables_share_elec), 1), round(float(r.per_capita_electricity)), round(float(r.electricity_generation), 1)])
    if len(rows) >= 20:
        pts[c] = rows
print("scatter countries", len(pts))

json.dump({"source": "Our World in Data, owid-energy-data.csv (github.com/owid/energy-data)",
           "mixSources": list(SRC), "mix": mix, "heatYears": [2000, 2024], "heat": heat, "scatter": pts},
          open(out, "w"), separators=(",", ":"))
