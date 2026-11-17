export function errorHandler(err,req,res,next){
 console.error(err);
 if(err.code===11000)return res.status(409).json({message:'A record with this value already exists.'});
 if(err.name==='ValidationError')return res.status(400).json({message:err.message});
 res.status(err.status||500).json({message:process.env.NODE_ENV==='production'?'Server error.':err.message||'Server error.'});
}
