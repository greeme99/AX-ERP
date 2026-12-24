// Run only against the disposable loopback ERP instance populated by MES P9 cross-app E2E.
// NODE_PATH may point to a temporary playwright installation; no production SSO or credentials.
const assert = require('node:assert/strict')
const { chromium, request } = require('playwright')
const base = new URL(process.env.ERP_P9_UI_URL || 'http://127.0.0.1:58000')
assert.equal(base.hostname,'127.0.0.1')
;(async () => {
  const api = await request.newContext({baseURL:base.origin})
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH || '/usr/bin/chromium',args:['--no-sandbox']})
  try {
    async function pageFor(role) {
      const res = await api.post('/api/auth/login',{data:{email:role+'@standard-erp.local',password:'demo1234'}})
      assert.equal(res.status(),200)
      const session=await res.json()
      const ctx=await browser.newContext()
      await ctx.addInitScript(s=>{localStorage.setItem('erp_access_token',s.access_token);localStorage.setItem('erp_refresh_token',s.refresh_token)},session)
      const page=await ctx.newPage()
      const errors=[];page.on('pageerror',e=>errors.push(e.message))
      await page.goto(base.origin+'/integrations')
      await page.getByText('MES 완료실적 대사',{exact:true}).waitFor()
      return {ctx,page,errors}
    }
    const prod=await pageFor('production')
    await prod.page.getByText('P9-OUTPUT',{exact:true}).waitFor()
    const row=prod.page.getByRole('row').filter({hasText:'P9-OUTPUT'})
    assert.equal(await row.count(),1)
    assert.match(await row.innerText(),/10 \/ 7 \/ 1/)
    assert.match(await row.innerText(),/대사 대기/)
    await prod.page.getByRole('button',{name:'새로고침'}).click()
    await prod.page.getByText('P9-OUTPUT',{exact:true}).waitFor()
    assert.equal(await row.count(),1)
    assert.deepEqual(prod.errors,[])
    await prod.ctx.close()
    const sales=await pageFor('sales')
    await sales.page.getByText('생산담당 또는 관리자만 완료실적을 조회할 수 있습니다.').waitFor()
    assert.equal(await sales.page.getByText('P9-OUTPUT',{exact:true}).count(),0)
    assert.deepEqual(sales.errors,[])
    await sales.ctx.close()
    console.log('ERP real Chromium: production view/refresh and sales RBAC 2/2')
  } finally { await browser.close();await api.dispose() }
})().catch(e=>{console.error(e);process.exitCode=1})
