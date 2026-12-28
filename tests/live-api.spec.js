import { expect, test } from '@playwright/test'

test('real PostgreSQL round-trip: create, refresh, edit, and delete through the browser', async ({ page, request }) => {
  test.skip(process.env.RUN_LIVE_API !== '1', 'Opt in with RUN_LIVE_API=1 and start the local API/database first.')
  test.setTimeout(60_000)
  const api = 'http://127.0.0.1:3001'
  const email = `sidequest-browser-test-${Date.now()}@example.com`
  let id
  try {
    await page.goto('/my-profile?new=1')
    await page.getByLabel('First name', { exact: true }).fill('Integration')
    await page.getByLabel('Last name', { exact: true }).fill('Student')
    await page.getByLabel('Major', { exact: true }).fill('Computer Science')
    await page.getByLabel('Graduation year', { exact: true }).fill('2029')
    await page.getByLabel('Bio', { exact: true }).fill('Testing real database persistence.')
    await page.getByLabel('Contact email').fill(email)
    await page.getByRole('button', { name: 'Create profile', exact: true }).click()
    await expect(page).toHaveURL(/\/students\/\d+$/)
    id = new URL(page.url()).pathname.split('/').at(-1)
    await expect(page.getByRole('heading', { name: 'Integration Student', exact: true })).toBeVisible()
    await page.reload()
    await expect(page.locator('.profile-bio')).toHaveText('Testing real database persistence.')
    const row = await (await request.get(`${api}/users/${id}`)).json()
    expect(row.email).toBe(email)
    expect(row.first_name).toBe('Integration')
    await page.getByRole('link', { name: 'Edit profile', exact: true }).click()
    await page.getByLabel('Bio', { exact: true }).fill('Updated and stored in PostgreSQL.')
    await page.getByRole('button', { name: 'Save changes', exact: true }).click()
    await expect(page.locator('.profile-bio')).toHaveText('Updated and stored in PostgreSQL.')
    await page.reload()
    await expect(page.locator('.profile-bio')).toHaveText('Updated and stored in PostgreSQL.')
    await page.getByRole('button', { name: 'Save Integration Student', exact: true }).click()
    await page.getByRole('button', { name: 'Delete profile', exact: true }).click()
    await page.getByRole('button', { name: 'Confirm delete', exact: true }).click()
    await expect(page).toHaveURL('/')
    expect((await request.get(`${api}/users/${id}`)).status()).toBe(404)
    await expect(page.getByRole('link', { name: 'Saved 0', exact: true })).toBeVisible()
  } finally {
    // Remove only this test's unique record, even if an earlier assertion fails.
    if (!id) {
      const response = await request.get(`${api}/users`)
      if (response.ok()) id = (await response.json()).find((user) => user.email === email)?.id
    }
    if (id) {
      const response = await request.get(`${api}/users/${id}`)
      if (response.ok() && (await response.json()).email === email) await request.delete(`${api}/users/${id}`)
    }
  }
})
