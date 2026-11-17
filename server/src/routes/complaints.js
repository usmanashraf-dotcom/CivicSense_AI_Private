import {Router} from 'express';
import Complaint from '../models/Complaint.js';
import {protect,allowRoles} from '../middleware/auth.js';
import {analyzeComplaint} from '../services/aiService.js';
const router=Router();
router.use(protect);
router.post('/',async(req,res,next)=>{
 try{
  const {title,description,category,address,coordinates}=req.body;
  if(!title||!description||!category||!address)return res.status(400).json({message:'Title, description, category and address are required.'});
  if(coordinates!==undefined&&(!Array.isArray(coordinates)||coordinates.length!==2||!coordinates.every(Number.isFinite)||Math.abs(coordinates[0])>180||Math.abs(coordinates[1])>90))return res.status(400).json({message:'Coordinates must be a valid [longitude, latitude] pair.'});
  const aiAnalysis=await analyzeComplaint({title,description,category});
  const trackingId=`CS-${new Date().getFullYear()}-${Date.now().toString().slice(-7)}`;
  const complaint=await Complaint.create({trackingId,title,description,category,location:{address,coordinates},priority:aiAnalysis.suggestedPriority,department:aiAnalysis.suggestedDepartment,citizen:req.user.id,aiAnalysis,status:'AI Analyzed',statusHistory:[{status:'Submitted',note:'Report received.',changedBy:req.user.id},{status:'AI Analyzed',note:'Demo triage recommendation generated.',changedBy:req.user.id}]});
  res.status(201).json({complaint});
 }catch(e){next(e);}
});
router.get('/',async(req,res,next)=>{
 try{
  const query=req.user.role==='citizen'?{citizen:req.user.id}:{};
  if(req.query.status)query.status=req.query.status;
  if(req.query.category)query.category=req.query.category;
  const page=Math.max(1,Number(req.query.page)||1),limit=Math.min(100,Math.max(1,Number(req.query.limit)||20));
  const [items,total]=await Promise.all([Complaint.find(query).sort({createdAt:-1}).skip((page-1)*limit).limit(limit).populate('citizen','name email'),Complaint.countDocuments(query)]);
  res.json({items,total,page,pages:Math.ceil(total/limit)});
 }catch(e){next(e);}
});
router.get('/:id',async(req,res,next)=>{
 try{const item=await Complaint.findOne({$or:[{_id:req.params.id},{trackingId:req.params.id}]}).populate('citizen','name email');if(!item)return res.status(404).json({message:'Complaint not found.'});if(req.user.role==='citizen'&&!item.citizen._id.equals(req.user.id))return res.sendStatus(403);res.json({complaint:item});}catch(e){next(e);}
});
router.patch('/:id/status',allowRoles('department_staff','government_admin','super_admin'),async(req,res,next)=>{
 try{
  const allowed=['Submitted','AI Analyzed','Assigned','In Progress','Resolved'];if(!allowed.includes(req.body.status))return res.status(400).json({message:'Invalid status.'});
  const item=await Complaint.findById(req.params.id);if(!item)return res.status(404).json({message:'Complaint not found.'});
  item.status=req.body.status;item.statusHistory.push({status:req.body.status,note:req.body.note||'Status updated.',changedBy:req.user.id});await item.save();res.json({complaint:item});
 }catch(e){next(e);}
});
export default router;
