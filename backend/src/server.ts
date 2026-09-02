import { app } from './app.js'
import { env } from './config/env.js'

app.listen(env.port, () => {
  console.log(`GorilaZone API executando em http://localhost:${env.port}/api`)
})

