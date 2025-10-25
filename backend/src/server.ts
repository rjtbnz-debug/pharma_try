import { app } from './app'
import { env } from './config/env'

const start = () => {
  const port = env.PORT

  app.listen(port, () => {
    console.log(`PharmaTry backend listening on port ${port}`)
  })
}

start()
