import { screen, waitFor } from '@testing-library/react'
import type { MockLink } from '@apollo/client/testing'
import { useLocation } from 'react-router-dom'
import { describe, expect, it } from 'vitest'

import LoginPage from './LoginPage'
import { LOGIN } from '../../graphql/auth/Login.gql'
import { renderWithProviders } from '../../test/renderWithProviders'

/** Mostra a URL atual para conferir que as credenciais saíram da barra de endereço. */
function LocationProbe() {
  const { pathname, hash } = useLocation()
  return <output data-testid="location">{pathname + hash}</output>
}

function renderLogin(route: string, mocks: readonly MockLink.MockedResponse[] = []) {
  return renderWithProviders(
    <>
      <LoginPage />
      <LocationProbe />
    </>,
    { route, path: '/login', mocks },
  )
}

describe('LoginPage — credenciais pela URL', () => {
  it('começa com os campos vazios quando a URL não traz credenciais', () => {
    renderLogin('/login')

    expect(screen.getByLabelText('E-mail')).toHaveValue('')
    expect(screen.getByLabelText('Senha')).toHaveValue('')
  })

  it('preenche e-mail e senha a partir do fragmento, decodificando caracteres especiais', () => {
    const senha = 'De&mo#2026+'
    renderLogin(`/login#email=${encodeURIComponent('demo@cmms.com')}&senha=${encodeURIComponent(senha)}`)

    expect(screen.getByLabelText('E-mail')).toHaveValue('demo@cmms.com')
    expect(screen.getByLabelText('Senha')).toHaveValue(senha)
  })

  it('remove as credenciais da URL depois de lê-las', async () => {
    renderLogin('/login#email=demo%40cmms.com&senha=Demo%402026')

    await waitFor(() => expect(screen.getByTestId('location')).toHaveTextContent(/^\/login$/))
    expect(screen.getByLabelText('E-mail')).toHaveValue('demo@cmms.com')
  })

  it('envia as credenciais pré-preenchidas ao clicar em Entrar', async () => {
    let enviado = false
    const loginMock: MockLink.MockedResponse = {
      request: { query: LOGIN, variables: { input: { email: 'demo@cmms.com', password: 'Demo@2026' } } },
      result: () => {
        enviado = true
        return { data: { login: { __typename: 'AuthPayload', accessToken: 'token' } } }
      },
    }
    const { user } = renderLogin('/login#email=demo%40cmms.com&senha=Demo%402026', [loginMock])

    await user.click(screen.getByRole('button', { name: 'Entrar' }))

    await waitFor(() => expect(enviado).toBe(true))
  })
})
