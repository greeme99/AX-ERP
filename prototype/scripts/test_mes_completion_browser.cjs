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
    assert.match(await row.innerText(),/B \/ 2/)
    await prod.page.getByRole('button',{name:'새로고침'}).click()
    await prod.page.getByText('P9-OUTPUT',{exact:true}).waitFor()
    assert.equal(await row.count(),1)
    if (process.env.P10_REVIEW === '1') {
      const admin = await pageFor('admin')
      async function act(session, label, revision) {
        const r = session.page.getByRole('row').filter({hasText:'P10-UI'})
        const button = name => r.getByRole('button',{name,exact:true})
        if (revision <= 2) await button('대사 검토').click()
        else await button('검토 갱신').click()
        if (session === prod) {
          await r.getByLabel('매핑 선택').waitFor();
          const options = await r.getByLabel('매핑 선택').locator('option').all();
          assert.ok(options.length >= 2);
          await r.getByLabel('매핑 선택').selectOption({index:1});
          const selected=await r.getByLabel('매핑 선택').inputValue();
          assert.match(selected,/^\d+:\d+$/);
        }
        else assert.equal(await r.getByLabel('매핑 선택').count(),0)
        await r.getByLabel('검토 사유').fill('현장 확인 '+revision)
        await button(label).click()
        await r.getByText('v'+revision+' '+label,{exact:false}).waitFor({timeout:5000})
      }
      await act(prod,'검토 제출',1)
      await act(admin,'반려',2)
      await act(prod,'검토 제출',3)
      await act(admin,'대사 승인(전표 미반영)',4)
      assert.deepEqual(admin.errors,[])
      await admin.ctx.close()
      console.log('P10 Chromium submit/reject/resubmit/approve 4/4')
    }
    if (process.env.P11_REVIEW === '1') {
      const r = prod.page.getByRole('row').filter({hasText:'P11-UI'})
      assert.match(await r.innerText(),/ASSEMBLY \/ 2/)
      await r.getByRole('button',{name:'대사 검토',exact:true}).click()
      const select = r.getByLabel('매핑 선택')
      await select.waitFor()
      const available = await select.locator('option').evaluateAll(opts=>opts.map(o=>({value:o.value,text:o.textContent})).filter(o=>o.value))
      assert.ok(new Set(available.map(o=>o.value.split(':')[0])).size>=2)
      assert.ok(available.every(o=>o.text.includes('ASSEMBLY')))
      const selected=available.find(o=>o.value.split(':')[0]!==available[0].value.split(':')[0])
      await select.selectOption(selected.value)
      await r.getByLabel('검토 사유').fill('P11 multi-WO')
      await r.getByRole('button',{name:'검토 제출',exact:true}).click()
      await r.getByText('v1 검토 제출',{exact:false}).waitFor()
      assert.match(await r.innerText(),new RegExp('WO #'+selected.value.split(':')[0]+' · ASSEMBLY'))
      console.log('P11 Chromium distinct multi-WO selection 1/1')
    }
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
