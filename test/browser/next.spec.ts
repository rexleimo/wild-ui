import { expect, test } from '@playwright/test';

test('server filters, sorts, pages and handles empty results', async ({ page }) => {
  await page.goto('/#/patterns/business');
  const search = page.getByRole('searchbox', { name: '搜索模型' });
  await expect(page.getByText('Atlas-00001')).toBeVisible();
  await page.getByRole('button', { name: '下一页', exact: true }).click();
  await expect(page.getByText('Cedar-00011')).toBeVisible();
  await search.fill('Atlas');
  await expect(page.getByText('Atlas-00001')).toBeVisible();
  await page.getByRole('button', { name: '模型', exact: true }).click();
  await expect(page.locator('th[aria-sort=ascending]')).toHaveCount(1);
  await search.fill('no match');
  await page.getByRole('button', { name: '清除筛选' }).click();
  await expect(search).toHaveValue('');
  await expect(page.getByText('Atlas-00001')).toBeVisible();
});

test('schema wizard retains values, validates selection, logs deployment and loads children', async ({ page }) => {
  await page.goto('/#/patterns/business');
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  await button('下一步').click();
  const name = page.getByLabel('模型标识');
  await expect(name).toBeFocused();
  await name.fill('TestModel');
  await page.getByLabel('所属区域').selectOption('华南');
  await page.getByLabel('启用限流').check();
  await page.getByLabel('每分钟请求上限').fill('100');
  await button('下一步').click();
  await button('模拟部署').click();
  await expect(page.getByText('至少选择一个团队')).toBeVisible();
  await page.getByLabel('研发', { exact: true }).check();
  await button('加入 · 1').click();
  await button('上一步').click();
  await expect(name).toHaveValue('TestModel');
  await button('下一步').click();
  await button('模拟部署').click();
  await expect(page.getByText('华南 · 研发 · 100 RPM')).toBeVisible();
  await button('多模态').click();
  await page.getByLabel('Cedar', { exact: true }).check();
  await expect(page.getByText('模型分类 · 已选 1')).toBeVisible();
  await page.getByLabel('分类 1').selectOption('media');
  await page.getByLabel('分类 2').selectOption('delta');
  await expect(page.getByText('media / delta')).toBeVisible();
  await button('前移响应').click();
  await expect(page.locator('.rw-dashboard section').first()).toHaveAccessibleName('响应');
});

test('code chat persists replies, pasted attachments and draft after reload', async ({ page }) => {
  await page.goto('/#/patterns/ai-workbench/code');
  await page.getByRole('button', { name: '生成 JSON 配置' }).click();
  await expect(page.locator('.rw-artifact')).toContainText('指标配置');
  const message = page.getByRole('textbox', { name: '消息' });
  await message.fill('继续检查');
  await message.evaluate(el => {
    const data = new DataTransfer();
    data.setData('text/plain', 'long'.repeat(200));
    el.dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }));
  });
  await expect(page.getByText('粘贴文本-1.txt')).toBeVisible();
  await page.reload();
  await expect(message).toHaveValue('继续检查');
  await expect(page.getByText('粘贴文本-1.txt')).toBeVisible();
  await expect(page.locator('.rw-artifact')).toContainText('指标配置');
});

test('AI comparison can stop and stream different replies via an intercepted same-origin proxy', async ({ page }) => {
  await page.goto('/#/patterns/ai-lab');
  await page.getByText('提示词模板库').click();
  await page.getByLabel('模型', { exact: true }).fill('Atlas');
  await page.getByText('填入提问').click();
  await expect(page.getByLabel('共同提问')).toHaveValue(/Atlas/);
  await page.getByText('开始模拟对比').click();
  await page.getByText('中断任务').click();
  await expect(page.getByText('已取消').first()).toBeVisible();
  await page.route('**/api/chat/completions', route => {
    const { model } = route.request().postDataJSON();
    return route.fulfill({ contentType: 'text/event-stream', body:
      'data: ' + JSON.stringify({ choices: [{ delta: { content: model + ' 测试成功' } }] }) + '\n\ndata: [DONE]\n\n' });
  });
  await page.getByLabel('使用同源模型服务').check();
  await page.getByText('发送到两个模型').click();
  await expect(page.getByText('Atlas 测试成功')).toBeVisible();
  await expect(page.getByText('Birch 测试成功')).toBeVisible();
});

test('theme editor and constrained preview work at 320px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 780 });
  await page.goto('/#/patterns/system');
  await page.getByText('定制主题').click();
  await page.getByLabel(/圆角/).press('End');
  await expect(page.locator('.system-example')).toHaveCSS('border-radius','24px');
  await page.goto('/#/patterns/playground');
  await page.getByLabel('JSX 源码').fill('<Card><Button>执行</Button></Card>');
  await page.getByText('执行', { exact: true }).click();
  await expect(page.locator('output')).toHaveText('执行');
  await page.getByLabel('JSX 源码').fill('<Card><script>alert(1)</script></Card>');
  await expect(page.getByRole('alert')).toBeVisible();
  for (const name of ['business','ai-lab','playground']) {
    await page.goto('/#/patterns/' + name);
    await page.locator('h1').waitFor();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  }
});


test('voice input produces a WAV attachment from a synthetic track without microphone access', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'mediaDevices', { value: { getUserMedia: async () => {
      const context = new AudioContext();
      const source = context.createOscillator();
      const target = context.createMediaStreamDestination();
      source.connect(target);
      source.start();
      return target.stream;
    } } });
  });
  await page.goto('/#/patterns/ai-lab');
  await page.getByRole('button', { name: /录音 ·/ }).click();
  const stop = page.getByRole('button', { name: '结束录音' });
  await expect(stop).toBeEnabled();
  // Allow several Opus frames to reach MediaRecorder before finalizing.
  await page.waitForTimeout(600);
  await stop.click();
  await expect(page.locator('audio')).toHaveAttribute('src', /^data:audio\/wav;base64,UklGR/);
  await page.getByRole('button', { name: '移除' }).click();
  await expect(page.locator('audio')).toHaveCount(0);
});

test('drag handles reorder dashboard and tree siblings independently', async ({ page }) => {
  await page.goto('/#/patterns/business');
  const rows = page.locator('.rw-tree-row');
  await rows.first().dragTo(rows.nth(1));
  await expect(rows.first()).toContainText('多模态');
  const handles = page.locator('.rw-dashboard [draggable=true]');
  await handles.first().dragTo(handles.nth(1));
  await expect(handles.first()).toContainText('响应');
});
