import mongoose from 'mongoose';
const schema=new mongoose.Schema({
 trackingId:{type:String,required:true,unique:true,index:true},
 title:{type:String,required:true,trim:true,maxlength:140},
 description:{type:String,required:true,maxlength:3000},
 category:{type:String,required:true},
 location:{address:{type:String,required:true},coordinates:{type:[Number],default:undefined}},
 priority:{type:String,enum:['Critical','High','Medium','Low'],default:'Medium'},
 status:{type:String,enum:['Submitted','AI Analyzed','Assigned','In Progress','Resolved'],default:'Submitted'},
 department:{type:String,default:null},
 citizen:{type:mongoose.Schema.Types.ObjectId,ref:'User',required:true},
 aiAnalysis:{type:mongoose.Schema.Types.Mixed,default:null},
 statusHistory:[{status:String,note:String,changedAt:{type:Date,default:Date.now},changedBy:{type:mongoose.Schema.Types.ObjectId,ref:'User'}}]
},{timestamps:true});
schema.index({'location.coordinates':'2dsphere'});
export default mongoose.model('Complaint',schema);
