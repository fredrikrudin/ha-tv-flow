[← Alla kort](README.sv.md) · [English](traffic-card.md)

# Trafikläge nu

`custom:trafikverket-traffic-card`

Trafiken just nu i en överblick: en samlad status, medel- och lägsta hastighet och totalt flöde med trend, hur mätpunkterna fördelar sig på hastighetsklasser, en hastighetsgraf och de långsammaste mätpunkterna.

![Trafikläge nu](../images/cards/traffic-card.sv.png)

## Exempel

```yaml
type: custom:trafikverket-traffic-card
title: Trafikläge nu
hours: 3
max_sites: 5
```

## Inställningar

| Inställning | Standard | Beskrivning |
|---|---|---|
| `title` | – | Kortets rubrik |
| `max_sites` | 5 | Långsammaste mätpunkter som listas (0 = ingen lista) |
| `hours` | 3 | Hastighetsgrafens längd (0 = ingen graf) |
| `queue_speed` | 30 | km/h – en mätpunkt under detta räknas som kö |
| `slow_speed` | 50 | km/h – en mätpunkt under detta räknas som tät trafik |
| `entry` | första platsen | Konfigurations-id om du har flera platser |

## Vad kortet visar

- **Status** – *Fritt flöde*, *Tät trafik* eller *Köbildning*, med hur många mätpunkter som berörs.
- **Medelhastighet, lägsta hastighet och flöde.** Pilen är förändringen de senaste 30 minuterna.
- **Fördelningsstapeln** – hur många mätpunkter som ligger i varje hastighetsklass (≥ 70, 50–70, 30–50, < 30 km/h).
- **Hastighetsgrafen** visar medelhastigheten ur Home Assistants historik (kräver recorder).
- **Långsammast just nu** med väg och ort, riktning, hastighet, flöde och avstånd. Klicka på en rad för [detaljfönstret](details-window.sv.md).

Statusen är en grov uppskattning: Trafikverket anger inga hastighetsgränser, så en mätpunkt på en 50-gata kan se *tät* ut i normal fart. Justera `queue_speed` och `slow_speed` efter dina vägar.
