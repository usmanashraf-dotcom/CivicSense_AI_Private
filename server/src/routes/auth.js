import {Router} from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import {protect,allowRoles} from '../middleware/auth.js';
const router=Router();
const roles=['citizen','department_staff','government_admin','super_admin'];
const departments=['Road Maintenance','Sanitation','Water Management','Electricity','Traffic Management','Environmental Protection'];
router.post('/register',async(req,res,next)=>{
 try{
  const {name,email,password}=req.body;
  if(!name||!email||!password||password.length<8)return res.status(400).json({message:'Name, valid email and password (8+ characters) are required.'});
  const passwordHash=await bcrypt.hash(password,12);
  const user=await User.create({name,email,passwordHash,role:'citizen'});
  res.status(201).json({user:{id:user.id,name:user.name,email:user.email,role:user.role}});
 }catch(e){next(e);}
});
router.post('/login',async(req,res,next)=>{
 try{
  const {email,password}=req.body;const user=await User.findOne({email:email?.toLowerCase()});
  if(!user||!await bcrypt.compare(password||'',user.passwordHash))return res.status(401).json({message:'Email or password is incorrect.'});
  const token=jwt.sign({sub:user.id,role:user.role},process.env.JWT_SECRET,{expiresIn:'12h'});
  res.json({token,user:{id:user.id,name:user.name,email:user.email,role:user.role,department:user.department}});
 }catch(e){next(e);}
});
router.get('/me',protect,(req,res)=>res.json({user:req.user}));
router.patch('/me',protect,async(req,res,next)=>{
 try{
  const name=typeof req.body.name==='string'?req.body.name.trim():'';
  if(!name||name.length>100)return res.status(400).json({message:'Name is required and must be 100 characters or fewer.'});
  const user=await User.findByIdAndUpdate(req.user.id,{name},{new:true,runValidators:true}).select('-passwordHash');
  if(!user)return res.status(404).json({message:'Account not found.'});
  res.json({user});
 }catch(e){next(e);}
});
router.patch('/me/password',protect,async(req,res,next)=>{
 try{
  const {currentPassword,newPassword}=req.body;
  if(typeof currentPassword!=='string'||typeof newPassword!=='string'||newPassword.length<8)return res.status(400).json({message:'Current password and a new password of at least 8 characters are required.'});
  const user=await User.findById(req.user.id);
  if(!user)return res.status(404).json({message:'Account not found.'});
  if(!await bcrypt.compare(currentPassword,user.passwordHash))return res.status(400).json({message:'Current password is incorrect.'});
  user.passwordHash=await bcrypt.hash(newPassword,12);
  await user.save();
  res.json({message:'Password changed successfully.'});
 }catch(e){next(e);}
});
router.get('/users',protect,allowRoles('government_admin','super_admin'),async(req,res,next)=>{
 try{
  const users=await User.find({}).select('name email role department createdAt').sort({createdAt:-1}).limit(200).lean();
  res.json({users:users.map(({_id,...user})=>({...user,id:String(_id)}))});
 }catch(e){next(e);}
});
router.patch('/users/:id/access',protect,allowRoles('government_admin','super_admin'),async(req,res,next)=>{
 try{
  const {role,department}=req.body;
  if(!roles.includes(role))return res.status(400).json({message:'Select a valid account role.'});
  if(req.params.id===req.user.id)return res.status(400).json({message:'You cannot change your own access.'});
  if(!/^[a-f\d]{24}$/i.test(req.params.id))return res.status(400).json({message:'Invalid user ID.'});
  const user=await User.findById(req.params.id);
  if(!user)return res.status(404).json({message:'User not found.'});
  if(req.user.role==='government_admin'&&(!['citizen','department_staff'].includes(role)||!['citizen','department_staff'].includes(user.role)))return res.status(403).json({message:'Government administrators can only manage citizen and department staff accounts.'});
  if(role==='department_staff'&&!departments.includes(department))return res.status(400).json({message:'Choose a valid department for department staff.'});
  user.role=role;
  user.department=role==='department_staff'?department:null;
  await user.save();
  res.json({user:{id:user.id,name:user.name,email:user.email,role:user.role,department:user.department,createdAt:user.createdAt}});
 }catch(e){next(e);}
});
export default router;
