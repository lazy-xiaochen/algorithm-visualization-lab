// Never put provider responses, callback parameters or exception messages in the URL.
export const loginErrors = {
  config: '登录配置不完整，请检查 Worker 的站点地址和 OAuth 配置。',
  cookie: '缺少登录 Cookie。请允许本站使用 Cookie，并在同一浏览器重新登录。',
  state: '登录请求已失效。请只保留一个登录页面，重新发起授权。',
  cancel: 'GitHub 授权已取消。',
  code: '授权码无效或已过期，请重新登录。',
  client: 'GitHub 未接受应用凭据，请核对同一 OAuth 应用的 Client ID 和 Worker 密钥。',
  redirect: '回调地址不匹配，请核对 GitHub OAuth 应用的 Redirect URI。',
  token: '未能从 GitHub 获取访问令牌，请稍后重新登录。',
  scope: 'GitHub 返回了额外权限，请撤销对此应用的授权后重新登录。',
  profile: '未能从 GitHub 获取账号信息，请稍后重新登录。',
  account: '此 GitHub 账号与绑定的站长账号不符，请切换账号。',
  storage: '无法验证登录请求或保存会话，请检查 D1 状态及站长绑定。',
}
export type LoginFailure = keyof typeof loginErrors
