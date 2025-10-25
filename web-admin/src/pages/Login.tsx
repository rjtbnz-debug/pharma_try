import { FormEvent, useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import LockOutlinedIcon from '@mui/icons-material/LockOutlined'
import {
  Alert,
  Avatar,
  Box,
  Button,
  Checkbox,
  FormControlLabel,
  Paper,
  Stack,
  TextField,
  Typography,
} from '@mui/material'
import { z } from 'zod'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import { login } from '@/store/authThunks'
import { selectAuthError, selectRememberMePreference, setRememberMe } from '@/store/authSlice'

const loginSchema = z.object({
  email: z.string().trim().min(1, 'Email is required').email('Enter a valid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters long'),
  rememberMe: z.boolean(),
})

type LocationState = {
  from?: {
    pathname: string
  }
}

export const LoginPage = () => {
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const location = useLocation()
  const apiError = useAppSelector(selectAuthError)
  const rememberMePreference = useAppSelector(selectRememberMePreference)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [touched, setTouched] = useState<{ email: boolean; password: boolean }>({ email: false, password: false })
  const [formState, setFormState] = useState({
    email: '',
    password: '',
    rememberMe: rememberMePreference,
  })

  const redirectPath = (location.state as LocationState | undefined)?.from?.pathname ?? '/dashboard'

  const validation = useMemo(() => {
    const result = loginSchema.safeParse(formState)

    if (result.success) {
      return { valid: true, errors: {} as Record<string, string> }
    }

    const errors: Record<string, string> = {}

    result.error.issues.forEach((issue) => {
      const field = issue.path[0]
      if (typeof field === 'string' && !errors[field]) {
        errors[field] = issue.message
      }
    })

    return { valid: false, errors }
  }, [formState])

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setTouched({ email: true, password: true })

    if (!validation.valid) {
      return
    }

    setIsSubmitting(true)

    try {
      await dispatch(
        login({
          email: formState.email,
          password: formState.password,
          rememberMe: formState.rememberMe,
        }),
      )
      navigate(redirectPath, { replace: true })
    } catch (error) {
      // error handled by slice
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleFieldBlur = (field: 'email' | 'password') => {
    setTouched((prev) => ({ ...prev, [field]: true }))
  }

  const fieldError = (field: 'email' | 'password') => {
    if (!touched[field]) {
      return undefined
    }

    return validation.errors[field]
  }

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

          {apiError ? <Alert severity="error">{apiError}</Alert> : null}

          <TextField
            label="Email"
            type="email"
            value={formState.email}
            onChange={(event) => setFormState((prev) => ({ ...prev, email: event.target.value }))}
            onBlur={() => handleFieldBlur('email')}
            error={Boolean(fieldError('email'))}
            helperText={fieldError('email')}
            required
            autoComplete="email"
            fullWidth
            disabled={isSubmitting}
          />
          <TextField
            label="Password"
            type="password"
            value={formState.password}
            onChange={(event) => setFormState((prev) => ({ ...prev, password: event.target.value }))}
            onBlur={() => handleFieldBlur('password')}
            error={Boolean(fieldError('password'))}
            helperText={fieldError('password')}
            required
            autoComplete="current-password"
            fullWidth
            disabled={isSubmitting}
          />

          <FormControlLabel
            control={
              <Checkbox
                checked={formState.rememberMe}
                onChange={(event) => {
                  const value = event.target.checked
                  setFormState((prev) => ({ ...prev, rememberMe: value }))
                  dispatch(setRememberMe(value))
                }}
                color="primary"
              />
            }
            label="Remember me on this device"
          />

          <Button type="submit" size="large" disabled={!validation.valid || isSubmitting} variant="contained">
            {isSubmitting ? 'Signing in…' : 'Sign In'}
          </Button>
        </Stack>
      </Paper>
    </Box>
  )
}
