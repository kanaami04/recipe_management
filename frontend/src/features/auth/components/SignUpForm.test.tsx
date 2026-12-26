import { http, HttpResponse } from 'msw'
import { beforeEach, describe, expect, it } from 'vitest'

import { clearAccessToken } from '@/shared/auth/tokenStore'
import { server } from '@/test/msw/server'
import { renderWithProviders, screen, userEvent, waitFor } from '@/test/renderWithProviders'

import { SignUpForm } from './SignUpForm'

describe('SignUpForm', () => {
  beforeEach(() => {
    window.history.pushState({}, '', '/signup')
    clearAccessToken()
  })

  it('登録に成功した時、入力した email と password でログインし、/top へ移ること。', async () => {
    // Arrange
    let loginBody: unknown
    server.use(
      http.post('*/api/auth/register/', () => HttpResponse.json({}, { status: 201 })),
      // バックエンドと同じく email が無いログインは 400 にする。
      http.post('*/api/token/', async ({ request }) => {
        const body = (await request.json()) as { email?: string }
        loginBody = body
        return body.email
          ? HttpResponse.json({ access: 'access-token' })
          : new HttpResponse(null, { status: 400 })
      }),
    )
    const user = userEvent.setup()
    renderWithProviders(<SignUpForm />)

    // Act
    await user.type(screen.getByLabelText('ユーザー名'), 'taro')
    await user.type(screen.getByLabelText('メールアドレス'), 'taro@example.com')
    await user.type(screen.getByLabelText('パスワード'), 'password123')
    await user.click(screen.getByRole('button', { name: '登録' }))

    // Assert
    await waitFor(() =>
      expect(loginBody).toEqual({ email: 'taro@example.com', password: 'password123' }),
    )
    await waitFor(() => expect(window.location.pathname).toBe('/top'))
  })
})
