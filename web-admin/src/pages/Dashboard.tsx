import { Box, Grid, Paper, Stack, Typography } from '@mui/material'

const metrics = [
  { label: 'Active Trials', value: '12', change: '+2 this week' },
  { label: 'Pending Approvals', value: '5', change: 'Awaiting review' },
  { label: 'New Enrollments', value: '43', change: 'In the last 7 days' },
]

export const DashboardPage = () => (
  <Stack spacing={3}>
    <Box>
      <Typography variant="h4" gutterBottom>
        Welcome back
      </Typography>
      <Typography color="text.secondary">
        Here&apos;s a quick overview of what&apos;s happening across your trials today.
      </Typography>
    </Box>

    <Grid container spacing={3}>
      {metrics.map((metric) => (
        <Grid key={metric.label} item xs={12} md={4}>
          <Paper sx={{ p: 3 }}>
            <Typography variant="overline" color="text.secondary">
              {metric.label}
            </Typography>
            <Typography variant="h4" component="p" sx={{ mt: 1 }}>
              {metric.value}
            </Typography>
            <Typography color="text.secondary" sx={{ mt: 0.5 }}>
              {metric.change}
            </Typography>
          </Paper>
        </Grid>
      ))}
    </Grid>

    <Paper sx={{ p: 3 }}>
      <Typography variant="h6">Recent Activity</Typography>
      <Typography color="text.secondary" sx={{ mt: 1 }}>
        Detailed analytics and reports will appear here once data sources are connected.
      </Typography>
    </Paper>
  </Stack>
)
