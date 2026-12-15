import { kinds } from '../../shared/model'
import type { Kind } from '../../shared/model'

export const titles: Record<Kind, string> = {
  notes: '学习记录|Journal',
  articles: '技术文章|Articles',
  practice: '算法实践|Practice',
  series: '专题探索|Series',
  timeline: '成长历程|Timeline',
  projects: '项目展示|Projects',
  about: '关于我|About',
}
export const routeFor = (kind: Kind) => (kind === 'practice' ? 'work' : kind)
export const kindPath = (path: string) => kinds.find((k) => routeFor(k) === path)
export const linkFor = (id: string) => (id === 'about' ? '#about' : '#read/' + id)
