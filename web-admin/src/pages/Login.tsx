import { FormEvent, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import LockOutlinedIcon from '@mui/icons-material/LockOutlined'
import { Avatar, Box, Button, Paper, Stack, TextField, Typography } from '@mui/material'
import { setCredentials } from '@/store/authSlice'
import { useAppDispatch } from '@/store/hooks'

type LocationState = {
  from?: {
    pathname: string
  }
}

export const LoginPage = () => {
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const location = useLocation()
  const [{ email, password }, setFormState] = useState({ email: '', password: '' })

  const redirectPath = (location.state as LocationState | undefined)?.from?.pathname ?? '/dashboard'

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    dispatch(
      setCredentials({
        token: 'placeholder-token',
        user: {
          name: email || 'Administrator',
          email,
        },
      }),
    )

    navigate(redirectPath, { replace: true })
  }

  const isSubmitDisabled = !email || !password

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: (theme) => theme.palette.background.default,
        px: 2,
      }}
    >
      <Paper elevation={3} component="form" onSubmit={handleSubmit} sx={{ width: '100%', maxWidth: 420, p: 5 }}>
        <Stack spacing={3}>
          <Stack spacing={1} alignItems="center">
            <Avatar sx={{ bgcolor: 'primary.main' }}>
              <LockOutlinedIcon />
            </Avatar>
            <Typography component="h1" variant="h5">
              Admin Sign In
            </Typography>
            <Typography color="text.secondary" align="center">
              Use your admin credentials to access the dashboard.
            </Typography>
          </Stack>

          <TextField
            label="Email"
            type="email"
            value={email}
            onChange={(event) => setFormState((prev) => ({ ...prev, email: event.target.value }))}
            required
            autoComplete="email"
            fullWidth
          />
          <TextField
            label="Password"
            type="password"
            value={password}
            onChange={(event) => setFormState((prev) => ({ ...prev, password: event.target.value }))}
            required
            autoComplete="current-password"
            fullWidth
          />

          <Button type="submit" size="large" disabled={isSubmitDisabled}>
            Sign In
          </Button>
        </Stack>
      </Paper>
    </Box>
  )
}
