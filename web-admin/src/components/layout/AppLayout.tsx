import { AppBar, Box, Button, Container, Toolbar, Typography } from '@mui/material'
import { Outlet } from 'react-router-dom'
import { logout, selectAuthUser } from '@/store/authSlice'
import { useAppDispatch, useAppSelector } from '@/store/hooks'

export const AppLayout = () => {
  const dispatch = useAppDispatch()
  const user = useAppSelector(selectAuthUser)

  const handleLogout = () => {
    dispatch(logout())
  }

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh', flexDirection: 'column' }}>
      <AppBar position="static" color="primary" elevation={0}>
        <Toolbar>
          <Typography variant="h6" component="div" sx={{ flexGrow: 1 }}>
            PharmaTry Admin
          </Typography>
          {user ? (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              <Typography variant="body1">{user.name}</Typography>
              <Button color="inherit" onClick={handleLogout}>
                Logout
              </Button>
            </Box>
          ) : null}
        </Toolbar>
      </AppBar>
      <Box
        component="main"
        sx={{
          flex: 1,
          py: 4,
          backgroundColor: (theme) => theme.palette.background.default,
        }}
      >
        <Container maxWidth="lg">
          <Outlet />
        </Container>
      </Box>
    </Box>
  )
}
