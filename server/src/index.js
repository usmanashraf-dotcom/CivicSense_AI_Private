import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import mongoose from 'mongoose';
import { fileURLToPath } from 'node:url';
import authRoutes from './routes/auth.js';
import complaintRoutes from './routes/complaints.js';
import { errorHandler } from './middleware/errorHandler.js';

const app=express();
const isProduction = process.env.NODE_ENV === 'production';
if (isProduction && (!process.env.MONGODB_URI || !process.env.JWT_SECRET)) {
  throw new Error('Production requires MONGODB_URI and JWT_SECRET.');
}
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      imgSrc: ["'self'", 'data:', 'blob:', 'https://*.tile.openstreetmap.org'],
    },
  },
}));
app.use(cors({origin:[process.env.CLIENT_ORIGIN||'http://localhost:5173','http://127.0.0.1:5173']}));
app.use(express.json({limit:'1mb'}));
app.use(morgan('dev'));
app.use(rateLimit({windowMs:15*60*1000,limit:250,standardHeaders:true,legacyHeaders:false}));
app.get('/api/health',(req,res)=>{
  const connected=mongoose.connection.readyState===1;
  res.status(connected?200:503).json({
    ok:connected,
    service:'CivicSense API',
    database:connected?'connected':'disconnected',
    timestamp:new Date().toISOString(),
  });
});
app.use('/api/auth',authRoutes);
app.use('/api/complaints',complaintRoutes);
if (isProduction) {
  const frontendPath = fileURLToPath(new URL('../public/', import.meta.url));
  app.use(express.static(frontendPath));
  app.get('*', (req, res, next) => {
    if (req.path === '/api' || req.path.startsWith('/api/')) return next();
    res.sendFile(fileURLToPath(new URL('../public/index.html', import.meta.url)));
  });
}
app.use(errorHandler);
const port=process.env.PORT||5000;
if(process.env.MONGODB_URI){
  mongoose.connect(process.env.MONGODB_URI).then(()=>console.log('MongoDB connected')).catch(e=>{
    console.error('MongoDB connection failed:',e.message);
    if(isProduction)process.exit(1);
  });
}else console.warn('MONGODB_URI missing. API starts, but database routes require MongoDB.');
app.listen(port,process.env.HOST||'127.0.0.1',()=>console.log(`CivicSense API listening on ${port}`));
