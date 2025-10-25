import { Paper, Stack, Typography } from '@mui/material'

export const OrdersPage = () => (
  <Stack spacing={3}>
    <Typography variant="h4">Order Workflow</Typography>
    <Paper sx={{ p: 3 }}>
      <Typography variant="h6">Pending Pharmacy Requests</Typography>
      <Typography color="text.secondary" sx={{ mt: 1 }}>
        Approve or escalate pharmacy replenishment requests to ensure timely fulfilment and avoid medicine
        stock-outs.
      </Typography>
    </Paper>
  </Stack>
)
