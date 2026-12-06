import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

const push = vi.fn()
const replace = vi.fn()
vi.mock('next/router', () => ({ useRouter: () => ({ push, replace, pathname: '/', reload: vi.fn() }) }))

vi.mock('../action/auth', () => ({
  getSession: vi.fn(),
  userRegister: vi.fn(),
  userLogin: vi.fn(),
  userLogout: vi.fn(),
}))
vi.mock('../action/weather', () => ({
  currentWeather: vi.fn(),
  recentReadings: vi.fn(),
  dailyHistory: vi.fn(),
}))

const auth = await import('../action/auth')
const weather = await import('../action/weather')
const { default: Register } = await import('../pages/register')
const { default: Home } = await import('../pages/index')

const session = {
  data: {
    user: { id: '1', userName: 'Camille', email: 'demo@example.com' },
    home: { name: 'Demo apartment', city: 'Paris', country: 'France', timezone: 'Europe/Paris' },
    demo: false,
  },
}

describe('sign-up form', () => {
  beforeEach(() => {
    auth.getSession.mockResolvedValue({ status: 401, error: 'You are not signed in' })
    auth.userRegister.mockResolvedValue({ data: { success: true } })
  })

  it('requires the terms and conditions checkbox and sends acceptTerms', async () => {
    const user = userEvent.setup()
    render(<Register />)
    await user.type(screen.getByLabelText('Name'), 'Alice')
    await user.type(screen.getByLabelText('Email'), 'alice@example.com')
    await user.type(screen.getByLabelText('Password'), 'correct-horse')
    await user.type(screen.getByLabelText('Confirm password'), 'correct-horse')

    await user.click(screen.getByRole('button', { name: 'Create account' }))
    expect(auth.userRegister).not.toHaveBeenCalled() // blocked by the required checkbox

    await user.click(screen.getByRole('checkbox'))
    await user.click(screen.getByRole('button', { name: 'Create account' }))
    expect(auth.userRegister).toHaveBeenCalledWith(expect.objectContaining({ email: 'alice@example.com', acceptTerms: true }))
    await waitFor(() => expect(push).toHaveBeenCalledWith('/settings#devices'))
  })
})

describe('dashboard', () => {
  beforeEach(() => {
    auth.getSession.mockResolvedValue(session)
    weather.dailyHistory.mockResolvedValue({ data: { data: [] } })
    weather.recentReadings.mockResolvedValue({ data: { data: [] } })
  })

  it('redirects to the sign-in page without a session', async () => {
    auth.getSession.mockResolvedValue({ status: 401, error: 'You are not signed in' })
    weather.currentWeather.mockResolvedValue({ data: { data: [] } })
    render(<Home />)
    await waitFor(() => expect(replace).toHaveBeenCalledWith('/login'))
  })

  it('shows the latest reading with the home location and an approximate lux value', async () => {
    weather.currentWeather.mockResolvedValue({
      data: {
        data: [{ temperature: 21.4, humidity: 48, lighting: 320, measuredAt: new Date().toISOString() }],
        device: { name: 'Living room sensor' },
      },
    })
    weather.recentReadings.mockResolvedValue({
      data: { data: [{ time: new Date(Date.now() - 3600e3).toISOString(), temperature: 21, humidity: 50, lighting: 300 }, { time: new Date().toISOString(), temperature: 21.4, humidity: 48, lighting: 320 }] },
    })
    render(<Home />)
    expect(await screen.findByTestId('value-temperature')).toHaveTextContent('21.4°C')
    expect(screen.getByTestId('value-lighting')).toHaveTextContent('~320lx')
    expect(screen.getByText(/Demo apartment · Paris, France/)).toBeTruthy()
    expect(screen.getByText(/Living room sensor/)).toBeTruthy()
    expect(screen.getByRole('img', { name: /Temperature, last 24 hours/ })).toBeTruthy()
  })

  it('explains how to add a device when there is no reading yet', async () => {
    weather.currentWeather.mockResolvedValue({ data: { data: [], device: null } })
    render(<Home />)
    expect(await screen.findByText('No readings yet')).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Add a device' }).getAttribute('href')).toBe('/settings#devices')
  })
})
