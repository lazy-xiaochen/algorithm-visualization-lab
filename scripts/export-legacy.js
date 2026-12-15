// Optional, read-only export for the ORIGINAL GitHub Pages build without an export button.
// Review this file, then run it only on your own original site's page.
(() => {
  if (location.origin !== 'https://lazy-xiaochen.github.io' ||
      !location.pathname.startsWith('/algorithm-visualization-lab/')) {
    throw new Error('请在原 GitHub Pages 站点运行')
  }
  const prefix = 'algorithm-visualization-lab/v1/'
  const learning = JSON.parse(localStorage.getItem(prefix+'learning'))
  const experiment = JSON.parse(localStorage.getItem(prefix+'experiment'))
  if (!learning || !experiment) throw new Error('缺少原始记录，请核对浏览器和来源')
  const file = {format:'algolab-learning-v1', learning, experiment}
  const url = URL.createObjectURL(new Blob([JSON.stringify(file)],{type:'application/json'}))
  const a = document.createElement('a')
  a.href = url
  a.download = 'learning-'+Date.now()+'.json'
  a.click()
  setTimeout(()=>URL.revokeObjectURL(url),2000)
})()
