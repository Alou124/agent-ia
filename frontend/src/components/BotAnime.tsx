import { useId } from "react";

type Props = {
  taille?: number; // largeur du bot en pixels
};

function BotAnime({ taille = 160 }: Props) {
  // Un identifiant unique par bot, pour que les dégradés de deux bots ne se mélangent pas
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  const degrade = "url(#corps" + id + ")";

  return (
    <svg
      width={taille}
      height={taille * 1.1}
      viewBox="0 0 200 220"
      role="img"
      aria-label="DevFlow, l'assistant IA"
    >
      <defs>
        <linearGradient id={"corps" + id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#7c3aed" />
          <stop offset="100%" stopColor="#0ea5e9" />
        </linearGradient>
      </defs>

      {/* Ombre au sol */}
      <ellipse className="bot-ombre" cx="100" cy="212" rx="38" ry="6" fill="#0f172a" />

      {/* Tout le bot flotte doucement */}
      <g className="bot-flotte">
        {/* Antenne qui clignote */}
        <line x1="100" y1="34" x2="100" y2="16" stroke="#7c3aed" strokeWidth="5" strokeLinecap="round" />
        <circle className="bot-antenne" cx="100" cy="12" r="7" fill="#22d3ee" />

        {/* Oreilles */}
        <rect x="28" y="62" width="14" height="30" rx="7" fill={degrade} />
        <rect x="158" y="62" width="14" height="30" rx="7" fill={degrade} />

        {/* Tête */}
        <rect x="38" y="30" width="124" height="98" rx="38" fill={degrade} />
        {/* Écran du visage */}
        <rect x="52" y="44" width="96" height="68" rx="28" fill="#0f172a" />

        {/* Yeux (ils clignent) */}
        <g className="bot-oeil">
          <ellipse cx="80" cy="72" rx="9" ry="12" fill="#22d3ee" />
          <circle cx="83" cy="67" r="3" fill="white" />
        </g>
        <g className="bot-oeil">
          <ellipse cx="120" cy="72" rx="9" ry="12" fill="#22d3ee" />
          <circle cx="123" cy="67" r="3" fill="white" />
        </g>

        {/* Joues */}
        <circle cx="64" cy="94" r="6" fill="#f472b6" opacity="0.55" />
        <circle cx="136" cy="94" r="6" fill="#f472b6" opacity="0.55" />

        {/* Sourire */}
        <path d="M82 94 Q100 110 118 94" stroke="#22d3ee" strokeWidth="5" strokeLinecap="round" fill="none" />

        {/* Corps */}
        <rect x="64" y="134" width="72" height="62" rx="26" fill={degrade} />
        <text
          x="100"
          y="172"
          textAnchor="middle"
          fontSize="20"
          fontWeight="bold"
          fill="white"
          fontFamily="monospace"
        >
          {"</>"}
        </text>

        {/* Bras gauche */}
        <rect x="44" y="142" width="18" height="46" rx="9" fill={degrade} />
        <circle cx="53" cy="190" r="10" fill="#e0e7ff" />

        {/* Bras droit qui salue */}
        <g className="bot-bras">
          <rect x="138" y="142" width="18" height="46" rx="9" fill={degrade} />
          <circle cx="147" cy="190" r="10" fill="#e0e7ff" />
        </g>
      </g>
    </svg>
  );
}

export default BotAnime;