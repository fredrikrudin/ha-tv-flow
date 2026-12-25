[← Alla kort](README.sv.md) · [English](road-card.md)

# Vägöversikt

`custom:trafikverket-road-card`

En kort sammanfattning av väglaget runt dig: Trafikverkets väglag, värdena från närmaste väderstation och en **uppskattad** halkrisk, med de besvärliga sträckorna under.

![Vägöversikt](../images/cards/road-card.sv.png)

## Exempel

```yaml
type: custom:trafikverket-road-card
title: Väglag nu
max_roads: 3
```

## Inställningar

| Inställning | Standard | Beskrivning |
|---|---|---|
| `title` | – | Kortets rubrik |
| `max_roads` | 3 | Besvärliga sträckor som listas (0 = inga) |
| `entry` | första platsen | Konfigurations-id om du har flera platser |

## Vad kortet visar

- **Rubriken** – det sämsta av Trafikverkets väglag och uppskattningen, med antal besvärliga sträckor. Skälen till uppskattningen står under: låg friktion, nederbörd, vägbana under noll, daggpunkt över vägbanans temperatur (risk för rimfrost) och så vidare.
- **Värden** från närmaste station: vägbanans temperatur, luftens temperatur och daggpunkt, friktion, nederbörd och vind.
- **Etiketter** med Trafikverkets varningar och orsaker.
- **Besvärliga sträckor**, värst först, med avstånd. Klicka på en för [detaljfönstret](details-window.sv.md).

Uppskattningen är en tumregel utifrån stationens värden, ingen prognos. Vägnamn, varningar och orsaker kommer från Trafikverket och är på svenska.
