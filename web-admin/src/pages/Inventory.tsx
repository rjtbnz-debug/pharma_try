import { Paper, Stack, Typography } from '@mui/material'

export const InventoryPage = () => (
  <Stack spacing={3}>
    <Typography variant="h4">Inventory Management</Typography>
    <Paper sx={{ p: 3 }}>
      <Typography variant="h6">Stock Overview</Typography>
      <Typography color="text.secondary" sx={{ mt: 1 }}>
        Track medicine availability, lot expirations, and reorder points. Integrate with warehouse feeds to
        automatically reconcile stock levels.
      </Typography>
    </Paper>
  </Stack>
)
