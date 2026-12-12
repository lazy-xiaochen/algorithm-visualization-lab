import type { Group } from '../algorithms'

export const palette: Record<Group, string> = {
  traversal: '#098765', routes: '#4773dd', sort: '#d4792b', lookup: '#815ac9',
  structure: '#167e9e', spanning: '#579337', dynamic: '#c55c84', backtrack: '#be6340',
}

export function Mark() {
  return <svg width="38" height="38" viewBox="0 0 40 40" fill="none" aria-hidden="true">
    <rect width="40" height="40" rx="12" fill="#078567" />
    <path d="M10 27 19 11 30 27H10L26 18" stroke="white" strokeWidth="2.3" strokeLinejoin="round"/>
    {[[10,27],[19,11],[30,27],[26,18]].map(([x,y], i) => <circle key={i} cx={x} cy={y} r="3.5"
      stroke="#078567" strokeWidth="1.4" fill={i === 3 ? '#ffda72' : 'white'}/>)}
  </svg>
}

export function TopicArt({ group }: { group: Group }) {
  const color = palette[group]
  const points = [[12,33],[34,12],[36,53],[65,21],[65,47],[87,32]]
  function graph(edges: number[][]) {
    return <>
      {edges.map(([i,j], k) => <line key={k} x1={points[i][0]} y1={points[i][1]} x2={points[j][0]} y2={points[j][1]}
        stroke={color} strokeWidth="2.2" opacity={group === 'routes' && k > 2 ? .24 : .8} />)}
      {points.map(([x,y], i) => <circle key={i} cx={x} cy={y} r="6" stroke={color} strokeWidth="2.2"
        fill={i === 0 || i === 3 || i === 5 ? color : 'var(--panel)'}/>)}
    </>
  }
  return <svg aria-hidden="true" viewBox="0 0 100 66" className="topic-art" fill="none">
    {group === 'traversal' && graph([[0,1],[0,2],[1,3],[2,3],[2,4],[3,5],[4,5]])}
    {group === 'routes' && graph([[0,1],[1,3],[3,5],[0,2],[2,4],[3,4],[4,5]])}
    {group === 'spanning' && graph([[0,1],[0,2],[1,3],[3,4],[4,5]])}
    {group === 'sort' && [20,38,26,47,33,55].map((h,i) => <rect key={i} x={8+14*i} y={60-h} width="10" height={h} rx="3" fill={color} opacity={.38+i*.12}/>)}
    {group === 'lookup' && <>
      {[0,1,2,3,4].map(i => <rect key={i} x={5+i*19} y="24" width="15" height="21" rx="3" fill={color} opacity={i === 2 ? 1 : .27}/>)}
      <circle cx="50" cy="34" r="19" stroke={color} strokeWidth="3"/><path d="m64 47 11 11" stroke={color} strokeLinecap="round" strokeWidth="4"/>
    </>}
    {group === 'structure' && [0,1,2].map(i => <path key={i} d={`M10 ${37-i*12}l40 -17 40 17-40 17z`} fill={color} opacity={.34+i*.28} transform="translate(0 7)" stroke="var(--panel)" strokeWidth="2"/>)}
    {group === 'dynamic' && Array.from({length:20},(_,i) => <rect key={i} x={13+i%5*15} y={5+Math.floor(i/5)*15}
      width="12" height="12" rx="3" fill={color} opacity={i%6===0 ? 1 : i%3===0 ? .5 : .22}/>)}
    {group === 'backtrack' && <>
      <path d="M8 56V9h56v30H44V26H25v30h60V9" stroke={color} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round"/>
      <circle cx="8" cy="56" r="6" fill={color}/><circle cx="85" cy="9" r="6" fill={color}/>
    </>}
  </svg>
}

export function HeroMap() {
  const route = [[1,6],[2,6],[3,6],[3,5],[3,4],[4,4],[5,4],[6,4],[6,3],[6,2],[7,2],[8,2],[9,2],[9,1]]
  const walls = [[0,3],[1,3],[2,3],[2,4],[4,0],[4,1],[4,2],[4,3],[6,5],[6,6],[6,7],[7,5],[8,5],[9,5],[8,0],[8,1],[9,7],[10,3],[10,4]]
  const point = (x: number, y: number) => [220 + (x-y)*25, 13 + (x+y)*12]
  const diamond = 'M0 -12 25 0 0 12 -25 0Z'
  return <svg className="hero-map" viewBox="0 0 510 270" aria-hidden="true">
    <defs>
      <linearGradient id="tile-top" x2=".7" y2="1"><stop stopColor="#75edd0"/><stop offset="1" stopColor="#31bda0"/></linearGradient>
      <filter id="halo" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="5"/></filter>
    </defs>
    <g transform="translate(6 12)">
      {Array.from({ length: 88 }, (_, i) => {
        const x = i % 11
        const y = Math.floor(i / 11)
        const [px, py] = point(x,y)
        const marked = route.some(([a,b]) => a === x && b === y)
        return <g key={i} transform={`translate(${px} ${py})`}>
          <path d="M-25 0 0 12 25 0v10L0 22 -25 10Z" fill="#0b4b43" stroke="#237664" strokeWidth=".7"/>
          <path d={diamond} fill={marked ? '#3aa68b' : (x+y)%2 ? '#145d53' : '#166457'} stroke="#59a896" strokeWidth=".9"/>
        </g>
      })}
      {walls.map(([x,y], i) => <g key={i} transform={`translate(${point(x,y).join(' ')})`}>
        <path d="M-24 -17 0 -5V11L-24 0Z" fill="#209981"/>
        <path d="M24 -17 0 -5V11L24 0Z" fill="#107863"/>
        <path d="M-24 -17 0 -28 24 -17 0 -5Z" fill="url(#tile-top)" stroke="#91ecd1" strokeWidth=".8"/>
      </g>)}
      <polyline points={route.map(([x,y]) => point(x,y).join(',')).join(' ')} fill="none" stroke="#f5e188" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round"/>
      {route.map(([x,y],i) => <circle key={i} cx={point(x,y)[0]} cy={point(x,y)[1]} r={i % 3 ? 2 : 4} fill="#fff2af"/>)}
      {[route[0],route.at(-1)!].map(([x,y],i) => <g key={i} transform={`translate(${point(x,y).join(' ')})`}>
        <ellipse rx="20" ry="10" fill="#ffda6a" opacity=".7" filter="url(#halo)"/>
        <ellipse rx="15" ry="7" stroke="#fff2bd" strokeWidth="2" fill="#f3b949"/>
        {i === 0 ? <><path d="M0 -22V0" stroke="#fff" strokeWidth="3"/><circle cy="-24" r="7" stroke="#fff" strokeWidth="3" fill="#ffc94d"/></>
          : <><path d="M0 0V-40" stroke="#fffae3" strokeWidth="3"/><path d="M1 -41 27 -33 1 -23Z" fill="#ffcf64"/></>}
      </g>)}
    </g>
  </svg>
}
