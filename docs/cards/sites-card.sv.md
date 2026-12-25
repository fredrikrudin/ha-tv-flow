[← Alla kort](README.sv.md) · [English](sites-card.md)

# Trafik just nu

`custom:trafikverket-sites-card`

Alla mätpunkter inom radien i en sorterbar tabell: väg och ort, hastighet, flöde och avstånd.

![Trafik just nu](../images/cards/sites-card.sv.png)

## Exempel

```yaml
type: custom:trafikverket-sites-card
title: Trafik just nu
sort: distance
limit: 10
```

## Inställningar

| Inställning | Standard | Beskrivning |
|---|---|---|
| `title` | Trafik just nu | Kortets rubrik |
| `sort` | distance | `distance` (avstånd), `name` (namn), `speed` (hastighet) eller `flow` (flöde) |
| `order` | kolumnens | `asc` eller `desc`; avstånd, namn och hastighet börjar stigande, flöde fallande |
| `limit` | 10 | Rader innan *Visa alla* (0 = alla) |
| `entry` | första platsen | Konfigurations-id om du har flera platser |

## Så använder du kortet

- **Klicka på en kolumnrubrik** för att sortera på den, klicka igen för omvänd ordning. ▲/▼ visar aktuell sortering, ↕ de andra kolumnerna. Valet sparas i webbläsaren.
- **Namn** – väg och ort (t.ex. *E4 Upplands Väsby*) från OpenStreetMap, med mätpunkts-id och riktning under. Tills en mätpunkt slagits upp visas *Mätpunkt 1703*.
- **Hastigheten** i hastighetsklassens färg; *kö* under 30 km/h.
- **Klicka på en rad** för [detaljfönstret](details-window.sv.md).
- På smala skärmar döljs flödeskolumnen.
