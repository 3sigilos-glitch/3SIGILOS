import { Card } from "../data";
import { CardBack } from "./CardBack";
import { CardImg } from "./CardImg";

interface Props {
  card: Card;
  width: number;
  turned: boolean;
  /* Anima a viragem. Sem isto, uma carta já virada aparece logo de frente. */
  animate: boolean;
  reversed?: boolean;
  eager?: boolean;
}

/* Carta com verso, que se vira em três dimensões. */
export function TurnCard({ card, width, turned, animate, reversed = false, eager = false }: Props) {
  return (
    <span className={"turn-card" + (turned ? " turned" : "") + (animate ? " just" : "")}>
      <span className="turn-face turn-back">
        <CardBack />
      </span>
      <span className="turn-face turn-front" aria-hidden={!turned}>
        <span className={reversed ? "flip-rev" : undefined}>
          <CardImg key={card.slug} card={card} width={width} eager={eager} />
        </span>
      </span>
    </span>
  );
}
