import type { CSSProperties, ReactNode } from 'react'
import { Garment, type GarmentId } from './Garment'

/*
 * The four opening animations. Positions and sizes are in em, in a scene 36 wide and 38 high. Each thing
 * arrives once and then keeps moving, and the motion is all in styles/opening.css.
 */

type Vars = Record<`--${string}`, string>
const css = (vars: Vars) => vars as CSSProperties
type Box = [x: number, y: number, w: number, h: number]

/** Something placed in the scene: how it arrives, around the motion that goes on after. */
function Put({
  box,
  enter,
  loop = '',
  vars,
  children,
}: {
  box: Box
  enter: string
  loop?: string
  vars?: Vars
  children: ReactNode
}) {
  const [x, y, w, h] = box
  return (
    <div
      className="put"
      style={css({ '--x': `${x}em`, '--y': `${y}em`, '--w': `${w}em`, '--h': `${h}em`, ...vars })}
    >
      <div className={`fill ${enter}`}>
        <div className={`fill ${loop}`}>{children}</div>
      </div>
    </div>
  )
}

const Backdrop = ({ children }: { children: ReactNode }) => (
  <svg viewBox="0 0 360 380" className="ink">
    {children}
  </svg>
)

const HANGER = 'M50 30Q50 24 55 21Q60 16 55 11Q50 7 45 12M50 30L12 52H88Z'
const Hanger = () => (
  <svg className="ink hanger" viewBox="0 0 100 100">
    <path d={HANGER} strokeWidth="9" />
    <path d={HANGER} stroke="#d9dde2" strokeWidth="4" />
  </svg>
)
const Door = ({ side }: { side: 'left' | 'right' }) => (
  <div className={`closet-door ${side}`}>
    <svg className="ink" viewBox="0 0 130 340" preserveAspectRatio="none">
      <path d="M2 2H128V338H2Z" fill="#d9a86c" />
      <path d="M18 20H112V150H18ZM18 172H112V320H18Z" fill="#c8935a" />
    </svg>
  </div>
)

/** The doors open and clothes go onto the rack, the shelf and the floor. */
function HangingUp() {
  const inside = (id: GarmentId, box: Box, seconds: number, from: number) => {
    const hangs = id !== 'cap' && id !== 'sneaker'
    return (
      <Put
        box={box}
        enter={hangs ? 'hang' : 'toss'}
        loop={hangs ? 'swing' : ''}
        vars={{ '--z': '-1.3em', '--in': `${seconds}s`, '--from-x': `${from}em` }}
      >
        {hangs && <Hanger />}
        <Garment id={id} depth={hangs ? 1.2 : 1.5} />
      </Put>
    )
  }
  return (
    <>
      <div className="fill closet-back">
        <Backdrop>
          <path d="M50 10H310V350H50Z" fill="#b98249" />
          <path d="M62 22H298V338H62Z" fill="#6b4426" />
          <path d="M62 92H298V104H62Z" fill="#b98249" />
          <path d="M62 326H298V338H62Z" fill="#d9a86c" />
          <path d="M62 122H298" strokeWidth="9" />
          <path d="M62 122H298" stroke="#d9dde2" strokeWidth="4" />
          <path d="M66 350V364H84V350M276 350V364H294V350" fill="#8a5c30" />
        </Backdrop>
      </div>
      {inside('tee', [6.7, 14.2, 8.2, 8.2], 0.55, 16)}
      {inside('dress', [14.7, 14.2, 7.4, 10.2], 0.85, 4)}
      {inside('jeans', [22.6, 14.2, 6.2, 9.8], 1.15, -12)}
      {inside('cap', [8, 3.6, 7.6, 5.3], 1.45, 14)}
      {inside('sneaker', [18.6, 27.6, 8.6, 5.2], 1.75, -10)}
      <Door side="left" />
      <Door side="right" />
    </>
  )
}

const BUBBLES = [
  { x: 9, size: 2.2, seconds: 1.2, drift: 1 },
  { x: 15, size: 1.5, seconds: 1.6, drift: -2 },
  { x: 20, size: 2.6, seconds: 1.9, drift: 2 },
  { x: 26, size: 1.7, seconds: 1.4, drift: 3 },
  { x: 12, size: 1.4, seconds: 2.3, drift: -3 },
]

/** Clothes jump into the washing machine, the door shuts and they tumble. */
function WashDay() {
  const tumbling = (id: GarmentId, [x, y, w, h]: Box, turn: number) => (
    <div
      className="put"
      style={css({
        '--x': `${x}em`,
        '--y': `${y}em`,
        '--w': `${w}em`,
        '--h': `${h}em`,
        '--turn': `${turn}deg`,
      })}
    >
      <Garment id={id} depth={0} />
    </div>
  )
  return (
    <>
      <div className="fill washer">
        <Backdrop>
          <path
            d="M44 34Q44 22 56 22H304Q316 22 316 34V346Q316 356 306 356H54Q44 356 44 346Z"
            fill="#f6f3ec"
          />
          <path d="M290 23H304Q316 23 316 34V346Q316 356 306 356H290Z" fill="#d8d2c5" stroke="none" />
          <path d="M44 92H316" />
          <path d="M62 40H140V74H62Z" fill="#e3ddd0" />
          <path d="M84 57H118" />
          <path d="M160 57H176M188 57H204" stroke="#2f8f63" strokeWidth="7" />
          <path d="M66 356V368H92V356M268 356V368H294V356" fill="#4b4f57" />
        </Backdrop>
        <div className="drum">
          <div className="fill tumble">
            {tumbling('tee', [1.4, 3, 9, 9], -30)}
            {tumbling('jeans', [9.6, 6.6, 6.2, 9.8], 150)}
            {tumbling('sock', [5.4, 11.6, 4.4, 5.4], 60)}
            {tumbling('dress', [9.4, 0.2, 5, 6.9], 40)}
          </div>
          <div className="water" />
        </div>
        <div className="washer-door">
          <svg className="ink" viewBox="0 0 228 228">
            <circle cx="114" cy="114" r="103" strokeWidth="24" />
            <circle cx="114" cy="114" r="103" stroke="#aeb6c0" strokeWidth="17" />
            <path d="M52 92Q62 62 90 50M48 116V110" stroke="#fff" strokeWidth="7" opacity=".85" />
            <path d="M212 96H224V132H212Z" fill="#4b4f57" />
          </svg>
        </div>
        <div className="dial">
          <svg className="ink" viewBox="0 0 40 40">
            <circle cx="20" cy="20" r="17" fill="#e04b34" />
            <path d="M20 5V18" strokeWidth="5" />
          </svg>
        </div>
      </div>
      {BUBBLES.map((b) => (
        <div
          key={b.x}
          className="bubble"
          style={css({
            '--x': `${b.x}em`,
            '--w': `${b.size}em`,
            '--in': `${b.seconds}s`,
            '--drift': `${b.drift}em`,
          })}
        />
      ))}
      <Put
        box={[11, 15, 12, 12]}
        enter="dive"
        vars={{ '--in': '0.05s', '--from-x': '-10em', '--from-y': '8em' }}
      >
        <Garment id="tee" depth={1.2} />
      </Put>
      <Put
        box={[13, 14, 8, 12.6]}
        enter="dive"
        vars={{ '--in': '0.25s', '--from-x': '12em', '--from-y': '6em' }}
      >
        <Garment id="jeans" depth={1.2} />
      </Put>
    </>
  )
}

/** Clothes slide in along the line, then blow in the wind. The rope sags, so the middle ones sit lower. */
function Clothesline() {
  const pegged = (id: GarmentId, box: Box, offset: number, pegs: number[]) => (
    <Put box={box} enter="lean" loop="blow" vars={{ '--in': `${offset}s` }}>
      <Garment id={id} depth={1.2} />
      {pegs.map((x) => (
        <svg key={x} className="ink peg" viewBox="0 0 20 40" style={{ left: `${x}em` }}>
          <path d="M4 3H16L14 37H6Z" fill="#d9a86c" />
          <path d="M4 17H16" />
        </svg>
      ))}
    </Put>
  )
  return (
    <>
      <div className="fill clouds">
        <Backdrop>
          <path
            d="M52 66Q34 66 34 52Q34 38 50 38Q54 20 74 22Q90 22 96 36Q116 34 118 50Q118 66 100 66Z"
            fill="#e6f1fa"
          />
          <path
            d="M250 40Q236 40 236 29Q236 18 249 18Q254 5 270 8Q282 10 286 20Q302 20 302 31Q300 40 290 40Z"
            fill="#e6f1fa"
          />
        </Backdrop>
      </div>
      <Backdrop>
        <path d="M2 132H14V366H2ZM346 132H358V366H346Z" fill="#c8935a" />
        <path d="M-60 366H420" stroke="#2f8f63" strokeWidth="7" />
        <path
          d="M30 366L26 352M36 366L40 350M190 366L186 354M196 366L201 351M312 366L308 353M318 366L322 354"
          stroke="#2f8f63"
          strokeWidth="5"
        />
        <path d="M8 140Q180 176 352 140" className="rope" strokeWidth="4" />
      </Backdrop>
      <div className="fill along-line">
        {pegged('tee', [2.2, 15.4, 9.8, 9.8], -0.2, [2.3, 6.2])}
        {pegged('jeans', [12.8, 16.2, 7.4, 11.6], -0.9, [1.1, 5])}
        {pegged('dress', [21.2, 15.9, 7.4, 10.2], -1.5, [1.9, 4.1])}
        {pegged('sock', [29.6, 15.3, 4.4, 5.4], -0.5, [1])}
      </div>
    </>
  )
}

/** Pieces come together as an outfit, which turns around once and dances. */
function GettingDressed() {
  const shoe = (seconds: number, late: number) => (
    <Put
      box={[17.6, 33, 7.4, 4.4]}
      enter="drop"
      loop="step"
      vars={{
        '--in': `${seconds}s`,
        '--from-x': '14em',
        '--turn': '-40deg',
        '--late': `${late}s`,
        '--z': '0.6em',
      }}
    >
      <Garment id="sneaker" depth={2} />
    </Put>
  )
  return (
    <div className="fill twirl">
      <div className="fill groove">
        <Put
          box={[12.8, 20, 10.4, 16.3]}
          enter="drop"
          loop="beat"
          vars={{
            '--in': '0.1s',
            '--from-x': '-18em',
            '--from-y': '4em',
            '--turn': '-70deg',
            '--up': '-0.35em',
          }}
        >
          <Garment id="jeans" depth={2} />
        </Put>
        <Put
          box={[10.3, 8, 15.4, 15.4]}
          enter="drop"
          loop="beat"
          vars={{
            '--in': '0.35s',
            '--from-x': '18em',
            '--from-y': '-4em',
            '--turn': '60deg',
            '--up': '-0.7em',
            '--late': '-0.05s',
            '--z': '0.4em',
          }}
        >
          <Garment id="tee" depth={2.6} />
        </Put>
        {shoe(0.65, 0)}
        <div className="fill other-foot">{shoe(0.8, -0.6)}</div>
        <Put
          box={[13, 0.6, 10.6, 7.4]}
          enter="drop"
          loop="beat"
          vars={{
            '--in': '1s',
            '--from-y': '-10em',
            '--turn': '-30deg',
            '--up': '-1.5em',
            '--late': '-0.1s',
          }}
        >
          <Garment id="cap" depth={3} />
        </Put>
      </div>
    </div>
  )
}

export const SCENES = [HangingUp, WashDay, Clothesline, GettingDressed]
