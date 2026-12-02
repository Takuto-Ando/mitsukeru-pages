import { assetPath } from "../content/artwork";
import "./title-artwork.css";

// Original vectors from Figma frame 28:100 (29:652, 29:656, 28:171).
const titleCurve =
  "M-366.0027 86.6565C-272.9796 241.3613 3.8769 310.6269 108.8453 247.5054";
const titleDots = `
  M230.4903 862.4141C231.0885 859.9501 231.728 857.4871 232.4076 855.0271
  M245.1735 819.0541C247.1847 814.3991 249.3221 809.7711 251.5764 805.1761
  M270.2741 771.8841C272.9983 767.5851 275.8136 763.3361 278.7116 759.1441
  M301.9142 728.8081C305.2095 724.8981 308.5675 721.0637 311.9794 717.3118
  M339.0014 690.3178C342.8124 686.867 346.6584 683.5268 350.5294 680.3054
  M381.2324 657.6002C385.5944 654.7744 389.9544 652.1213 394.2974 649.6521
  M428.9794 633.8404C431.4334 633.018 433.8684 632.2705 436.2814 631.6002
`;
// One stroke reveals the authored dashes and both off-frame continuations.
const trailReveal = `
  M145 1755 C162 1410 153 1160 230.4903 862.4141
  C257 751 340 660 436.2814 631.6002 C629 577 1044 565 1550 600
`;
const tailPaths = [
  "M319.182 15.6813C308.7 10.0821 296.01 13.3861 287.765 21.6022L245.296 63.8522C228.776 78.8955 212.27 94.0412 194.698 107.666C124.876 161.948 31.5164 170.925 16.9262 265.351C9.68965 319.765 66.5883 348.038 114.291 345.524C211.159 346.006 303.963 280.965 332.413 187.883C346.944 138.411 359.254 52.1859 319.182 15.6813Z",
  "M319.182 15.6815C308.7 10.0822 296.01 13.3862 287.765 21.6023L245.296 63.8523C228.79 78.8664 212.256 94.0706 194.698 107.667C194.698 107.667 205.282 137.461 240.486 136.014C243.834 151.949 277.663 169.916 295.499 160.106C303.364 179.214 327.164 185.237 333.611 184.053C347.514 136.452 358.201 50.037 319.182 15.6815Z",
  "M345.731 99.0997C338.538 103.12 319.284 98.5442 315.001 87.9743C306.682 91.2929 286.098 91.1614 277.59 75.1678C264.374 81.074 250.544 74.2906 245.296 63.8524L287.765 21.6023C332.252 -12.9433 348.187 63.2968 345.731 99.0997Z",
] as const;

// The curves continue past the cropped design frame into the browser gutters.
const curveContinuation = "M-1380 9C-985 9 -612 -322 -366.0027 86.6565";
const dotsBelow = "M230.4903 862.4141C153 1160 162 1410 145 1755";
const dotsRight = "M436.2814 631.6002C629 577 1044 565 1550 600";

export function TitleArtwork() {
  return (
    <svg
      className="title-artwork"
      viewBox="0 0 402 874"
      aria-hidden="true"
      shapeRendering="geometricPrecision"
    >
      <defs>
        <mask
          id="title-trail-mask"
          maskUnits="userSpaceOnUse"
          x="100"
          y="535"
          width="1510"
          height="1260"
        >
          <path
            className="title-trail-reveal"
            d={trailReveal}
            fill="none"
            stroke="white"
            strokeWidth="54"
            pathLength={1}
          />
        </mask>
        <filter
          id="title-tail-shadow"
          x="-20%"
          y="-20%"
          width="140%"
          height="145%"
        >
          <feGaussianBlur stdDeviation="7.5" />
        </filter>
      </defs>
      <g fill="none" stroke="#f9a846" strokeWidth="16" strokeLinecap="round">
        <g mask="url(#title-trail-mask)">
          <path d={dotsBelow} strokeDasharray="8 43" strokeDashoffset="-39" />
          <path className="title-dot" d={titleDots} />
          <path
            className="title-dot-extension--end"
            d={dotsRight}
            strokeDasharray="8 45"
            strokeDashoffset="-43"
          />
        </g>
        <path
          className="title-curve-extension"
          d={curveContinuation}
          pathLength={1}
        />
        <path className="title-drawn-curve" d={titleCurve} pathLength={1} />
      </g>
      <g className="title-tail-travel">
        <g className="title-tail-sway">
          <g transform="matrix(0.164521 0.986373 0.986373 -0.164521 57.698 -73.21)">
            <path
              d={tailPaths[0]}
              fill="#000"
              opacity=".15"
              filter="url(#title-tail-shadow)"
              transform="translate(4 -0.67)"
            />
            <path d={tailPaths[0]} fill="#f9a846" />
            <path d={tailPaths[1]} fill="#feebcd" />
            <path
              d={tailPaths[2]}
              fill="#835c3b"
              stroke="#835c3b"
              strokeWidth="1.06359"
            />
          </g>
        </g>
      </g>
    </svg>
  );
}

export function ArchivedTitleArtwork() {
  return (
    <>
      <img
        className="design3-title-tail"
        alt=""
        src={assetPath("figma/entry/tail.svg")}
      />
      <img
        className="design3-title-curve"
        alt=""
        src={assetPath("figma/entry/curve.svg")}
      />
      <img
        className="design3-title-trail"
        alt=""
        src={assetPath("figma/entry/trail.svg")}
      />
    </>
  );
}
