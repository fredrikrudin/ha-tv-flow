[← Alla kort](README.sv.md) · [English](details-window.md)

# Detaljfönstret

Inget eget kort: fönstret som öppnas när du klickar på en punkt i något av integrationens kort (eller **Detaljer** i en popup-ruta på kartan). Home Assistants egen dialog för en `geo_location`-entitet visar alltid *avståndet* – det här fönstret visar det som är viktigt för varje sorts punkt.

## Mätpunkt

Hastighet, lägsta hastighet, flöde och avstånd, **hastigheten de senaste 24 timmarna** (medel och lägst över färgade hastighetsband) och alla körfält med mätpunkts-id.

![Detaljfönster för en mätpunkt](../images/cards/details-flow.sv.png)

Integrationen sparar hastigheten för varje mätpunkt i 24 timmar, även över omstarter; den använder också entitetens historik när det finns en entitet.

## Vägarbeten och andra händelser

Status (*Pågår – 9 dagar kvar*, *Börjar om …*, *Avslutad*), start och slut med datum och tid (eller *tills vidare*), typ, väg, plats, tillfällig begränsning, påverkan och länk till Trafikverket.

![Detaljfönster för ett vägarbete](../images/cards/details-event.sv.png)

Väglagssträckor och väderstationer visar sina detaljer på samma sätt. **Visa entitet** öppnar Home Assistants egen dialog när entiteten finns (inte med *Kartpunkter i Home Assistant: Dolda*). Stäng med ×, Esc eller ett klick utanför.
