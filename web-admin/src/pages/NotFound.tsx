import { Box, Button, Stack, Typography } from '@mui/material'
import { Link as RouterLink } from 'react-router-dom'

export const NotFoundPage = () => (
  <Box
    sx={{
      minHeight: '60vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
    }}
  >
    <Stack spacing={2} textAlign="center">
      <Typography variant="h3">Page not found</Typography>
      <Typography color="text.secondary">
        The page you are looking for either doesn&apos;t exist or has moved.
      </Typography>
      <Button component={RouterLink} to="/dashboard" variant="contained">
        Back to dashboard
      </Button>
    </Stack>
  </Box>
)
