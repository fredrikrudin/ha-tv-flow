[← Alla kort](README.sv.md) · [English](site-card.md)

# Mätpunkt

`custom:trafikverket-site-card`

En mätpunkt för trafikflöde i detalj: total hastighet och flöde, och hastighet och flöde per riktning och körfält. Bra för vägen du kör varje dag.

![Mätpunkt](../images/cards/site-card.sv.png)

## Exempel

```yaml
type: custom:trafikverket-site-card
site_id: 1703
title: Min pendling
```

## Inställningar

| Inställning | Standard | Beskrivning |
|---|---|---|
| `site_id` | närmaste | Mätpunkten som visas; utan den den närmaste |
| `title` | – | Kortets rubrik |
| `queue_speed` | 30 | km/h – under detta visar mätpunkten en kövarning |
| `entry` | första platsen | Konfigurations-id om du har flera platser |

## Hitta mätpunktens id

Klicka på mätpunkten på kartan: popup-rutan visar *Mätpunkt 1703*. I tabellen [Trafik just nu](sites-card.sv.md) står id:t under namnet. Mätpunkter på samma plats slås ihop till en punkt (*1703 +3*) – `site_id` kan vara vilket av deras id som helst, och kortet visar då alla körfält på platsen.

Ringen visar hastigheten i hastighetsklassens färg. Klicka på rubriken för [detaljfönstret](details-window.sv.md) med hastighetsgrafen för de senaste 24 timmarna.
