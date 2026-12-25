[← Alla kort](README.sv.md) · [English](road-watch-card.md)

# Vägbevakning

`custom:trafikverket-road-watch-card`

Allt om **en väg** inom din radie – väglag, vägväder, trafik och händelser – med **larm** när något du väljer inträffar.

![Vägbevakning med larm](../images/cards/road-watch-card.sv.png)

## Exempel

```yaml
type: custom:trafikverket-road-watch-card
road: E4
title: E4 Stockholm – Uppsala
alerts: [accident, queue, slippery]
```

Visa kortet bara när något händer:

```yaml
type: custom:trafikverket-road-watch-card
road: "267"
alerts: [accident, obstacle, queue]
hide_when_clear: true
```

## Inställningar

| Inställning | Standard | Beskrivning |
|---|---|---|
| `road` | välj i kortet | Vägnummer: `E4`, `E18`, `267`, `Väg 83` … |
| `title` | – | Visas bredvid vägskylten |
| `alerts` | `[accident, obstacle, queue, slippery]` | Villkor som utlöser larm (se nedan) |
| `queue_speed` | 30 | km/h – larmet `queue` |
| `slow_speed` | 50 | km/h – larmet `slow` |
| `grip_below` | 0.3 | Friktion – del av larmet `slippery` |
| `hide_when_clear` | false | `true`: kortet är dolt tills ett larm utlöses |
| `show` | alla | Sektioner och ordning: `condition`, `weather`, `traffic`, `events` |
| `events` | 5 | Händelser innan *Visa alla* (0 = alla) |
| `road_works` | true | Visa vägarbeten bland händelserna |
| `entry` | första platsen | Konfigurations-id om du har flera platser |

## Raderna

Varje rad börjar med en ikon; håll muspekaren över (eller tryck länge på) en ikon för dess text.

| Rad | Innehåll |
|---|---|
| Rubrik | Vägskylt (grön för E-vägar, blå för övriga nummer), rubrik och samlad status: *Olycka*, *Varning*, *Störning*, *Inga störningar* |
| Larm | En rad per utlöst larm – klicka för detaljfönstret |
| Väglag | Sämsta sträckan med varningar, en stapel över alla sträckor (grön → röd) och normala / alla sträckor |
| Vägväder | Stationer inom 2 km från vägen: lägsta vägbanetemperatur, lufttemperatur, friktion, nederbörd |
| Trafik | Mätpunkter på vägen: medel- och lägsta hastighet (klickbar), flöde per timme, var det står kö eller går långsamt |
| Händelser | En rad var, olyckor först, med hur länge de pågår och avstånd |

## Larm

| Larm | Utlöses av | Färg |
|---|---|---|
| `accident` | olycka på vägen | röd |
| `obstacle` | hinder | röd |
| `queue` | en mätpunkt under `queue_speed` | röd |
| `slow` | en mätpunkt under `slow_speed` | orange |
| `slippery` | mycket besvärligt väglag, is- och snövägbana eller friktion under `grip_below` | röd |
| `difficult` | allt väglag utom normalt | orange |
| `roadworks` | vägarbete | orange |
| `event` | övriga händelser | orange |

Ett utlöst larm visar vad som utlöste det (t.ex. *Kö vid Rotebro (24 km/h)*) och gör kortets ram röd eller orange. Kortet visar läget just nu – för en pushnotis i mobilen behövs en automation på en entitet.

## Välja väg

Utan `road` listar kortet vägarna som har data inom radien just nu; klicka på en. Valet sparas i webbläsaren, och knappen ⇄ byter väg.

![Vägbevakning – välj väg](../images/cards/road-watch-card-pick.sv.png)

Vilka punkter som hör till vägen: väglagssträckor och händelser via vägnumret, mätpunkter via vägen de namngetts med (OpenStreetMap eller närmaste väglagssträcka), väderstationer via avståndet.
