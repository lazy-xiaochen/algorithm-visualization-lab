import type { compareAlgorithms } from './search'

export const challenges = [
  { title: '让 DFS 绕远|Take the long way', goal: '设计一张可达地图，让 DFS 的路径步数至少是 BFS 的两倍。|Build a reachable map where DFS takes at least twice as many hops as BFS.' },
  { title: '少探索一半|Explore half as much', goal: '让 A* 与 Dijkstra 找到相同最低代价，且 A* 探索数不超过后者的一半。|Match Dijkstra’s cost while exploring at most half as many nodes with A*.' },
  { title: '近路更贵|A costly shortcut', goal: '让 BFS 走得比 Dijkstra 更短，但花费更高。试着给近路增加地形代价。|Make BFS use fewer hops but more cost than Dijkstra. Add costly terrain to the shortcut.' },
]

export function gradeChallenge(id: number, results: ReturnType<typeof compareAlgorithms>) {
  const [bfs, dfs, dijkstra, astar] = results
  if (!results.every(result => result.found)) {
    return { success:false, feedback:'请先连通起点和终点。|Connect the endpoints first.' }
  }
  if (id === 0) return {
    success:dfs.distance! >= bfs.distance! * 2,
    feedback:`DFS ${dfs.distance} / BFS ${bfs.distance} 步|DFS ${dfs.distance} / BFS ${bfs.distance} hops`,
  }
  if (id === 1) return {
    success:astar.cost === dijkstra.cost && 2 * astar.visited.length <= dijkstra.visited.length,
    feedback:`A* ${astar.visited.length} / Dijkstra ${dijkstra.visited.length} 个节点|A* ${astar.visited.length} / Dijkstra ${dijkstra.visited.length} nodes`,
  }
  return {
    success:bfs.distance! < dijkstra.distance! && bfs.cost! > dijkstra.cost!,
    feedback:`步数 ${bfs.distance} / ${dijkstra.distance}，代价 ${bfs.cost} / ${dijkstra.cost}|Hops ${bfs.distance} / ${dijkstra.distance}, cost ${bfs.cost} / ${dijkstra.cost}`,
  }
}
