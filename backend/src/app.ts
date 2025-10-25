import cors, { CorsOptions } from 'cors';
import express from 'express';
import helmet from 'helmet';

import { config } from './config/env';
import { errorHandler } from './middleware/errorHandler';
import { notFoundHandler } from './middleware/notFoundHandler';
import { requestLogger } from './middleware/requestLogger';
import router from './routes';

const app = express();

app.disable('x-powered-by');

const corsOrigin = config.CORS_ORIGIN;
const corsOptions: CorsOptions = {
  origin: corsOrigin === '*' ? true : corsOrigin.split(',').map((origin) => origin.trim()),
  credentials: true,
};

app.use(requestLogger);
app.use(helmet());
app.use(cors(corsOptions));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use('/api', router);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
