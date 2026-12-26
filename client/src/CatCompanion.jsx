import { useState } from 'react';
import './CatCompanion.css';

let catInstanceCounter = 0;

const VALID_ACTIONS = new Set([
  'sleeping',
  'peeking',
  'jumping',
  'waving',
  'completed',
]);

export default function CatCompanion({
  action = 'waving',
  size = 220,
  className = '',
  style,
  ariaLabel,
  onClick,
}) {
  const [uid] = useState(() => {
    catInstanceCounter += 1;
    return `c${catInstanceCounter}`;
  });

  const currentAction = VALID_ACTIONS.has(action) ? action : 'waving';

  const ids = {
    creamFur: `cat-cream-${uid}`,
    caramelFur: `cat-caramel-${uid}`,
    innerEar: `cat-ear-${uid}`,
    iris: `cat-iris-${uid}`,
    blush: `cat-blush-${uid}`,
    peekClip: `cat-peek-clip-${uid}`,
  };

  const resolvedSize = typeof size === 'number' ? `${size}px` : size;

  return (
    <div
      className={`cat-companion cat--${currentAction} ${className}`.trim()}
      style={{ width: resolvedSize, height: resolvedSize, ...style }}
      role="img"
      aria-label={ariaLabel || `Animated cream and caramel cat ${currentAction}`}
      onClick={onClick}
    >
      <svg
        className="cat-svg"
        viewBox="0 0 220 220"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id={ids.creamFur} x1="10%" y1="0%" x2="25%" y2="100%">
            <stop offset="0%" stopColor="#FFFDF8" />
            <stop offset="60%" stopColor="#FBEBD4" />
            <stop offset="100%" stopColor="#EFD2AF" />
          </linearGradient>

          <linearGradient id={ids.caramelFur} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#EAA061" />
            <stop offset="55%" stopColor="#D47B3D" />
            <stop offset="100%" stopColor="#B35C24" />
          </linearGradient>

          <linearGradient id={ids.innerEar} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#FFC8D2" />
            <stop offset="100%" stopColor="#F693A9" />
          </linearGradient>

          <linearGradient id={ids.iris} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#466033" />
            <stop offset="48%" stopColor="#96B84B" />
            <stop offset="100%" stopColor="#F2DF74" />
          </linearGradient>

          <radialGradient id={ids.blush} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FF8CA2" stopOpacity="0.58" />
            <stop offset="100%" stopColor="#FF8CA2" stopOpacity="0" />
          </radialGradient>

          <clipPath id={ids.peekClip}>
            <rect x="0" y="0" width="220" height="208" />
          </clipPath>
        </defs>

        {currentAction !== 'peeking' && (
          <ellipse
            className="cat-shadow"
            cx="110"
            cy="192"
            rx={currentAction === 'sleeping' ? '64' : '44'}
            ry="8.5"
            fill="#3F2417"
            fillOpacity="0.18"
          />
        )}

        {currentAction === 'sleeping' && (
          <g className="cat-sleep-rig">
            <g className="cat-sleep-body">
              <path
                d="M52 162 C50 134, 74 118, 108 119 C142 120, 169 135, 169 162 C169 182, 146 190, 108 190 C72 190, 53 181, 52 162 Z"
                fill={`url(#${ids.creamFur})`}
                stroke="#4A2E20"
                strokeWidth="2.7"
                strokeLinejoin="round"
              />
              <path
                d="M54 162 C55 142, 72 132, 92 136 C105 139, 112 153, 104 170 C95 184, 74 186, 61 178 C55 174, 54 168, 54 162 Z"
                fill={`url(#${ids.creamFur})`}
                stroke="#4A2E20"
                strokeWidth="2.2"
              />
              <path
                d="M78 122 C104 117, 134 122, 152 137 C142 147, 120 150, 104 142 C91 136, 82 129, 78 122 Z"
                fill={`url(#${ids.caramelFur})`}
              />
              <path
                d="M106 121 C107 128, 106 133, 103 138 M123 122 C123 129, 121 135, 117 139"
                stroke="#9E4F1D"
                strokeWidth="2.1"
                strokeLinecap="round"
                opacity="0.55"
              />
            </g>

            <g className="cat-sleep-head-wrap">
              <path
                d="M112 178 C116 170, 136 168, 146 176 C152 181, 148 189, 135 189 C123 189, 110 185, 112 178 Z"
                fill={`url(#${ids.creamFur})`}
                stroke="#4A2E20"
                strokeWidth="2.5"
              />
              <path
                d="M137 183 L142 187 M142 180 L146 184"
                stroke="#4A2E20"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
              <g transform="translate(18, 42) rotate(10 110 100)">
                <CatHeadFront ids={ids} eyeMode="sleep" />
              </g>
            </g>

            <g className="cat-sleep-tail">
              <path
                d="M57 174 C57 189, 86 194, 114 188 C123 186, 124 176, 114 175 C94 175, 76 179, 64 168"
                fill={`url(#${ids.creamFur})`}
                stroke="#4A2E20"
                strokeWidth="2.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M99 177 C107 175, 116 174, 120 179 C122 184, 116 189, 106 189 C103 185, 101 181, 99 177 Z"
                fill={`url(#${ids.caramelFur})`}
                stroke="#4A2E20"
                strokeWidth="2.2"
                strokeLinejoin="round"
              />
            </g>

            <g className="cat-zzz-group" fill="#F2BE8D" fontFamily="system-ui, sans-serif" fontWeight="700">
              <text className="cat-zzz cat-zzz--1" x="164" y="120" fontSize="14">z</text>
              <text className="cat-zzz cat-zzz--2" x="176" y="103" fontSize="18">Z</text>
              <text className="cat-zzz cat-zzz--3" x="190" y="84" fontSize="22">z</text>
            </g>
          </g>
        )}

        {currentAction === 'peeking' && (
          <g clipPath={`url(#${ids.peekClip})`}>
            <g className="cat-peek-rig">
              <path
                d="M64 214 C66 176, 84 160, 110 160 C136 160, 154 176, 156 214 Z"
                fill={`url(#${ids.creamFur})`}
                stroke="#4A2E20"
                strokeWidth="2.6"
              />
              <g className="cat-peek-head" transform="translate(0, 46)">
                <CatHeadFront ids={ids} eyeMode="open" isPeeking />
              </g>
            </g>

            <g className="cat-peek-paws">
              <g transform="translate(61, 186)">
                <path
                  d="M2 22 C2 10, 7 2, 16 2 C25 2, 29 10, 29 22 Z"
                  fill={`url(#${ids.creamFur})`}
                  stroke="#4A2E20"
                  strokeWidth="2.5"
                  strokeLinejoin="round"
                />
                <path d="M10 11 L10 19 M16 9 L16 19 M22 11 L22 19" stroke="#4A2E20" strokeWidth="1.7" strokeLinecap="round" />
              </g>
              <g transform="translate(128, 186)">
                <path
                  d="M2 22 C2 10, 7 2, 16 2 C25 2, 29 10, 29 22 Z"
                  fill={`url(#${ids.creamFur})`}
                  stroke="#4A2E20"
                  strokeWidth="2.5"
                  strokeLinejoin="round"
                />
                <path d="M10 11 L10 19 M16 9 L16 19 M22 11 L22 19" stroke="#4A2E20" strokeWidth="1.7" strokeLinecap="round" />
              </g>
            </g>
          </g>
        )}

        {currentAction === 'jumping' && (
          <g className="cat-jump-rig">
            <g className="cat-jump-tail">
              <path
                d="M134 166 C158 164, 174 146, 170 124"
                stroke="#4A2E20"
                strokeWidth="12.5"
                strokeLinecap="round"
                fill="none"
              />
              <path
                d="M134 166 C158 164, 174 146, 170 124"
                stroke={`url(#${ids.creamFur})`}
                strokeWidth="8.2"
                strokeLinecap="round"
                fill="none"
              />
              <path
                d="M170 124 C168 112, 158 106, 150 112"
                stroke="#4A2E20"
                strokeWidth="11.5"
                strokeLinecap="round"
                fill="none"
              />
              <path
                d="M170 124 C168 112, 158 106, 150 112"
                stroke={`url(#${ids.caramelFur})`}
                strokeWidth="7.4"
                strokeLinecap="round"
                fill="none"
              />
            </g>

            <g className="cat-jump-hind">
              <path
                d="M84 162 C78 175, 76 184, 81 189 C87 192, 95 189, 96 181 C97 174, 97 167, 96 161 Z"
                fill={`url(#${ids.creamFur})`}
                stroke="#4A2E20"
                strokeWidth="2.5"
                strokeLinejoin="round"
              />
              <path
                d="M124 161 C123 167, 123 174, 124 181 C125 189, 133 192, 139 189 C144 184, 142 175, 136 162 Z"
                fill={`url(#${ids.creamFur})`}
                stroke="#4A2E20"
                strokeWidth="2.5"
                strokeLinejoin="round"
              />
            </g>

            <path
              d="M82 122 C75 135, 76 156, 85 167 C95 174, 125 174, 135 167 C144 156, 145 135, 138 122 Z"
              fill={`url(#${ids.creamFur})`}
              stroke="#4A2E20"
              strokeWidth="2.6"
              strokeLinejoin="round"
            />
            <path
              d="M127 128 C137 136, 142 148, 139 160 C131 158, 126 150, 125 140 C124 134, 125 130, 127 128 Z"
              fill={`url(#${ids.caramelFur})`}
            />
            <path
              d="M95 121 C102 129, 106 135, 110 140 C114 135, 118 129, 125 121 C122 132, 117 141, 110 146 C103 141, 98 132, 95 121 Z"
              fill="#FFFDF8"
              stroke="#4A2E20"
              strokeWidth="2"
              strokeLinejoin="round"
            />

            <g className="cat-jump-paw cat-jump-paw--left">
              <path
                d="M84 134 C71 124, 62 110, 65 98 C68 91, 76 92, 79 101 C81 110, 86 118, 92 125 Z"
                fill={`url(#${ids.creamFur})`}
                stroke="#4A2E20"
                strokeWidth="2.5"
                strokeLinejoin="round"
              />
              <ellipse cx="72" cy="104" rx="3.4" ry="2.8" fill="#FF96AB" />
              <circle cx="69" cy="98" r="1.5" fill="#FF96AB" />
              <circle cx="73" cy="97" r="1.5" fill="#FF96AB" />
            </g>

            <g className="cat-jump-paw cat-jump-paw--right">
              <path
                d="M136 134 C149 124, 158 110, 155 98 C152 91, 144 92, 141 101 C139 110, 134 118, 128 125 Z"
                fill={`url(#${ids.creamFur})`}
                stroke="#4A2E20"
                strokeWidth="2.5"
                strokeLinejoin="round"
              />
              <ellipse cx="148" cy="104" rx="3.4" ry="2.8" fill="#FF96AB" />
              <circle cx="151" cy="98" r="1.5" fill="#FF96AB" />
              <circle cx="147" cy="97" r="1.5" fill="#FF96AB" />
            </g>

            <g transform="translate(0, -10)">
              <CatHeadFront ids={ids} eyeMode="sparkle" />
            </g>

            <g className="cat-sparkles">
              <path
                className="cat-sparkle cat-sparkle--1"
                d="M42 54 L45 46 L48 54 L56 57 L48 60 L45 68 L42 60 L34 57 Z"
                fill="#FFD56B"
                stroke="#E5922E"
                strokeWidth="1.2"
              />
              <path
                className="cat-sparkle cat-sparkle--2"
                d="M178 48 L180 41 L183 48 L190 50 L183 53 L180 60 L178 53 L171 50 Z"
                fill="#FF9EB5"
                stroke="#E86484"
                strokeWidth="1.2"
              />
              <circle className="cat-sparkle cat-sparkle--3" cx="170" cy="96" r="3.6" fill="#FFD56B" />
            </g>
          </g>
        )}

        {currentAction === 'waving' && (
          <g className="cat-wave-rig">
            <g className="cat-wave-tail-base">
              <path
                d="M138 178 C158 176, 174 162, 174 142"
                stroke="#4A2E20"
                strokeWidth="13"
                strokeLinecap="round"
                fill="none"
              />
              <path
                d="M138 178 C158 176, 174 162, 174 142"
                stroke={`url(#${ids.creamFur})`}
                strokeWidth="8.4"
                strokeLinecap="round"
                fill="none"
              />
              <g className="cat-wave-tail-tip">
                <path
                  d="M174 142 C174 125, 162 116, 152 124"
                  stroke="#4A2E20"
                  strokeWidth="11.5"
                  strokeLinecap="round"
                  fill="none"
                />
                <path
                  d="M174 142 C174 125, 162 116, 152 124"
                  stroke={`url(#${ids.caramelFur})`}
                  strokeWidth="7.4"
                  strokeLinecap="round"
                  fill="none"
                />
              </g>
            </g>

            <g className="cat-sit-body">
              <path
                d="M84 120 C74 134, 70 154, 74 174 C77 187, 92 191, 114 191 C136 191, 146 182, 145 162 C144 142, 136 125, 126 118 Z"
                fill={`url(#${ids.creamFur})`}
                stroke="#4A2E20"
                strokeWidth="2.6"
                strokeLinejoin="round"
              />
              <path
                d="M128 132 C139 140, 144 155, 142 170 C134 168, 128 158, 127 146 C126 139, 127 135, 128 132 Z"
                fill={`url(#${ids.caramelFur})`}
              />
              <path
                d="M74 154 C71 168, 76 184, 92 188 C100 190, 105 184, 100 176 C94 166, 84 156, 74 154 Z"
                fill={`url(#${ids.creamFur})`}
                stroke="#4A2E20"
                strokeWidth="2.3"
              />
              <ellipse cx="90" cy="187" rx="10" ry="5.5" fill={`url(#${ids.creamFur})`} stroke="#4A2E20" strokeWidth="2.3" />

              <path
                d="M95 120 C102 128, 106 134, 110 139 C114 134, 118 128, 125 120 C122 132, 117 142, 110 147 C103 142, 98 132, 95 120 Z"
                fill="#FFFDF8"
                stroke="#4A2E20"
                strokeWidth="2"
                strokeLinejoin="round"
              />

              <path
                d="M116 144 C117 161, 118 176, 119 186 C120 191, 130 192, 132 187 C132 182, 129 179, 128 172 C127 161, 126 151, 125 143 Z"
                fill={`url(#${ids.creamFur})`}
                stroke="#4A2E20"
                strokeWidth="2.5"
                strokeLinejoin="round"
              />
              <path d="M123 185 L123 189 M127 185 L127 189" stroke="#4A2E20" strokeWidth="1.5" strokeLinecap="round" />
            </g>

            <g className="cat-wave-arm">
              <path
                d="M88 138 C78 134, 70 124, 67 112 L78 109 C82 118, 88 125, 95 130 Z"
                fill={`url(#${ids.creamFur})`}
                stroke="#4A2E20"
                strokeWidth="2.5"
                strokeLinejoin="round"
              />
              <g className="cat-wave-paw">
                <path
                  d="M67 112 C62 103, 63 94, 71 92 C78 91, 83 98, 80 109 Z"
                  fill={`url(#${ids.creamFur})`}
                  stroke="#4A2E20"
                  strokeWidth="2.5"
                  strokeLinejoin="round"
                />
                <ellipse cx="72" cy="103" rx="3.8" ry="3.1" fill="#FF96AB" />
                <circle cx="67.5" cy="96.5" r="1.7" fill="#FF96AB" />
                <circle cx="72" cy="95" r="1.7" fill="#FF96AB" />
                <circle cx="76" cy="97.5" r="1.7" fill="#FF96AB" />
              </g>
            </g>

            <g className="cat-wave-head" transform="translate(0, -6)">
              <CatHeadFront ids={ids} eyeMode="open" />
            </g>
          </g>
        )}

        {currentAction === 'completed' && (
          <g className="cat-done-rig">
            <g className="cat-wave-tail-base">
              <path
                d="M138 178 C158 176, 174 162, 174 142"
                stroke="#4A2E20"
                strokeWidth="13"
                strokeLinecap="round"
                fill="none"
              />
              <path
                d="M138 178 C158 176, 174 162, 174 142"
                stroke={`url(#${ids.creamFur})`}
                strokeWidth="8.4"
                strokeLinecap="round"
                fill="none"
              />
              <g className="cat-wave-tail-tip">
                <path
                  d="M174 142 C174 125, 162 116, 152 124"
                  stroke="#4A2E20"
                  strokeWidth="11.5"
                  strokeLinecap="round"
                  fill="none"
                />
                <path
                  d="M174 142 C174 125, 162 116, 152 124"
                  stroke={`url(#${ids.caramelFur})`}
                  strokeWidth="7.4"
                  strokeLinecap="round"
                  fill="none"
                />
              </g>
            </g>

            <g className="cat-done-body">
              <path
                d="M84 120 C74 134, 70 154, 74 174 C77 187, 92 191, 114 191 C136 191, 146 182, 145 162 C144 142, 136 125, 126 118 Z"
                fill={`url(#${ids.creamFur})`}
                stroke="#4A2E20"
                strokeWidth="2.6"
                strokeLinejoin="round"
              />
              <path
                d="M128 132 C139 140, 144 155, 142 170 C134 168, 128 158, 127 146 C126 139, 127 135, 128 132 Z"
                fill={`url(#${ids.caramelFur})`}
              />
              <path
                d="M74 154 C71 168, 76 184, 92 188 C100 190, 105 184, 100 176 C94 166, 84 156, 74 154 Z"
                fill={`url(#${ids.creamFur})`}
                stroke="#4A2E20"
                strokeWidth="2.3"
              />
              <ellipse cx="90" cy="187" rx="10" ry="5.5" fill={`url(#${ids.creamFur})`} stroke="#4A2E20" strokeWidth="2.3" />
              <ellipse cx="130" cy="187" rx="10" ry="5.5" fill={`url(#${ids.creamFur})`} stroke="#4A2E20" strokeWidth="2.3" />

              <path
                d="M95 120 C102 128, 106 134, 110 139 C114 134, 118 128, 125 120 C122 132, 117 142, 110 147 C103 142, 98 132, 95 120 Z"
                fill="#FFFDF8"
                stroke="#4A2E20"
                strokeWidth="2"
                strokeLinejoin="round"
              />
            </g>

            <g className="cat-clap-paw cat-clap-paw--left">
              <path
                d="M84 142 C85 131, 95 124, 104 128 C109 131, 108 140, 101 146 C94 152, 84 150, 84 142 Z"
                fill={`url(#${ids.creamFur})`}
                stroke="#4A2E20"
                strokeWidth="2.4"
              />
              <ellipse cx="98" cy="136" rx="3.4" ry="2.7" fill="#FF96AB" />
            </g>

            <g className="cat-clap-paw cat-clap-paw--right">
              <path
                d="M136 142 C135 131, 125 124, 116 128 C111 131, 112 140, 119 146 C126 152, 136 150, 136 142 Z"
                fill={`url(#${ids.creamFur})`}
                stroke="#4A2E20"
                strokeWidth="2.4"
              />
              <ellipse cx="122" cy="136" rx="3.4" ry="2.7" fill="#FF96AB" />
            </g>

            <g className="cat-done-head" transform="translate(0, -7)">
              <CatHeadFront ids={ids} eyeMode="happy" />
            </g>

            <g className="cat-done-confetti">
              <path
                className="cat-confetti-item cat-confetti--1"
                d="M44 58 L47 50 L50 58 L58 61 L50 64 L47 72 L44 64 L36 61 Z"
                fill="#FFD56B"
                stroke="#E5922E"
                strokeWidth="1.1"
              />
              <path
                className="cat-confetti-item cat-confetti--2"
                d="M174 52 L177 45 L180 52 L187 54 L180 57 L177 64 L174 57 L167 54 Z"
                fill="#FFD56B"
                stroke="#E5922E"
                strokeWidth="1.1"
              />
              <path
                className="cat-confetti-item cat-confetti--3"
                d="M110 26 C110 21, 102 19, 100 25 C98 30, 106 35, 110 39 C114 35, 122 30, 120 25 C118 19, 110 21, 110 26 Z"
                fill="#FF8DA5"
                stroke="#D95D79"
                strokeWidth="1.2"
              />
            </g>
          </g>
        )}
      </svg>
    </div>
  );
}

function CatHeadFront({ ids, eyeMode = 'open', isPeeking = false }) {
  return (
    <g className="cat-head">
      <g className="cat-ear cat-ear--left">
        <path
          d="M72 72 C61 48, 63 26, 73 23 C82 20, 96 36, 100 57 Z"
          fill={`url(#${ids.caramelFur})`}
          stroke="#4A2E20"
          strokeWidth="2.6"
          strokeLinejoin="round"
        />
        <path
          d="M74 64 C69 48, 70 35, 76 32 C82 30, 90 42, 93 57 Z"
          fill={`url(#${ids.innerEar})`}
        />
        <path d="M77 61 C78 53, 82 48, 87 52" stroke="#FFFDF8" strokeWidth="2.5" strokeLinecap="round" />
      </g>

      <g className="cat-ear cat-ear--right">
        <path
          d="M148 72 C159 48, 157 26, 147 23 C138 20, 124 36, 120 57 Z"
          fill={`url(#${ids.creamFur})`}
          stroke="#4A2E20"
          strokeWidth="2.6"
          strokeLinejoin="round"
        />
        <path
          d="M147 23 C153 26, 156 36, 153 47 C147 42, 141 36, 137 30 C141 25, 144 22, 147 23 Z"
          fill={`url(#${ids.caramelFur})`}
        />
        <path
          d="M146 64 C151 48, 150 35, 144 32 C138 30, 130 42, 127 57 Z"
          fill={`url(#${ids.innerEar})`}
        />
        <path d="M143 61 C142 53, 138 48, 133 52" stroke="#FFFDF8" strokeWidth="2.5" strokeLinecap="round" />
      </g>

      <path
        d="M65 89 C65 63, 84 49, 110 49 C136 49, 155 63, 155 89 C163 93, 163 101, 156 105 C158 111, 153 117, 144 118 C135 126, 123 129, 110 129 C97 129, 85 126, 76 118 C67 117, 62 111, 64 105 C57 101, 57 93, 65 89 Z"
        fill={`url(#${ids.creamFur})`}
        stroke="#4A2E20"
        strokeWidth="2.6"
        strokeLinejoin="round"
      />

      <path
        d="M72 68 C82 55, 96 50, 108 50 C103 61, 97 69, 86 74 C79 77, 72 75, 72 68 Z"
        fill={`url(#${ids.caramelFur})`}
      />
      <path
        d="M107 54 L107 62 M113 54 L113 62"
        stroke="#C9733A"
        strokeWidth="1.9"
        strokeLinecap="round"
        opacity="0.55"
      />

      <ellipse cx="78" cy="105" rx="9" ry="5" fill={`url(#${ids.blush})`} />
      <ellipse cx="142" cy="105" rx="9" ry="5" fill={`url(#${ids.blush})`} />

      {eyeMode === 'sleep' ? (
        <g className="cat-eyes cat-eyes--sleep" stroke="#4A2E20" strokeWidth="2.6" strokeLinecap="round" fill="none">
          <path d="M81 94 C85 99, 94 99, 98 94" />
          <path d="M122 94 C126 99, 135 99, 139 94" />
          <path d="M80 94 L77 96" strokeWidth="1.9" />
          <path d="M140 94 L143 96" strokeWidth="1.9" />
        </g>
      ) : eyeMode === 'happy' ? (
        <g className="cat-eyes cat-eyes--happy" stroke="#4A2E20" strokeWidth="2.8" strokeLinecap="round" fill="none">
          <path d="M80 95 Q89 83 98 95" />
          <path d="M122 95 Q131 83 140 95" />
        </g>
      ) : (
        <g className={`cat-eyes ${isPeeking ? 'cat-eyes--peek' : ''}`}>
          <g className="cat-eye-blink">
            <ellipse cx="89" cy="92" rx="8.8" ry="10.4" fill={`url(#${ids.iris})`} />
            <ellipse
              className="cat-pupil"
              cx="89.5"
              cy="92.5"
              rx={isPeeking || eyeMode === 'sparkle' ? '4.8' : '3.3'}
              ry="6.8"
              fill="#23140B"
            />
            <circle cx="86" cy="87" r="3.1" fill="#FFFFFF" />
            <circle cx="92.5" cy="96" r="1.5" fill="#FFFFFF" />
            {eyeMode === 'sparkle' && (
              <path d="M89 82 L90 85 L93 86 L90 87 L89 90 L88 87 L85 86 L88 85 Z" fill="#FFFDF4" />
            )}
            <path d="M78 88 C82 79, 96 79, 99 88" stroke="#4A2E20" strokeWidth="2.8" strokeLinecap="round" fill="none" />
            <path d="M79 86 L75 83" stroke="#4A2E20" strokeWidth="2" strokeLinecap="round" />
          </g>

          <g className="cat-eye-blink">
            <ellipse cx="131" cy="92" rx="8.8" ry="10.4" fill={`url(#${ids.iris})`} />
            <ellipse
              className="cat-pupil"
              cx="131.5"
              cy="92.5"
              rx={isPeeking || eyeMode === 'sparkle' ? '4.8' : '3.3'}
              ry="6.8"
              fill="#23140B"
            />
            <circle cx="128" cy="87" r="3.1" fill="#FFFFFF" />
            <circle cx="134.5" cy="96" r="1.5" fill="#FFFFFF" />
            {eyeMode === 'sparkle' && (
              <path d="M131 82 L132 85 L135 86 L132 87 L131 90 L130 87 L127 86 L130 85 Z" fill="#FFFDF4" />
            )}
            <path d="M121 88 C124 79, 138 79, 142 88" stroke="#4A2E20" strokeWidth="2.8" strokeLinecap="round" fill="none" />
            <path d="M141 86 L145 83" stroke="#4A2E20" strokeWidth="2" strokeLinecap="round" />
          </g>
        </g>
      )}

      <ellipse cx="110" cy="110" rx="11" ry="6.5" fill="#FFFDF9" opacity="0.7" />
      <path d="M107 103 L113 103 L110 106.8 Z" fill="#FF869E" stroke="#4A2E20" strokeWidth="1.3" strokeLinejoin="round" />
      {eyeMode === 'sparkle' || eyeMode === 'happy' ? (
        <path
          d="M103 109 Q106.5 113 110 109 Q113.5 113 117 109 Q114 117 110 116 Q106 117 103 109 Z"
          fill="#FF869E"
          stroke="#4A2E20"
          strokeWidth="1.7"
          strokeLinejoin="round"
        />
      ) : (
        <path
          d="M103 110 Q106.5 113.5 110 109.5 Q113.5 113.5 117 110"
          stroke="#4A2E20"
          strokeWidth="2"
          strokeLinecap="round"
          fill="none"
        />
      )}

      <g stroke="#7B533E" strokeWidth="1.6" strokeLinecap="round" opacity="0.76">
        <path d="M68 98 L49 94" />
        <path d="M67 105 L49 107" />
        <path d="M152 98 L171 94" />
        <path d="M153 105 L171 107" />
      </g>
    </g>
  );
}