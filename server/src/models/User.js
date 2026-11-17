import mongoose from 'mongoose';
const userSchema=new mongoose.Schema({
 name:{type:String,required:true,trim:true,maxlength:100},
 email:{type:String,required:true,unique:true,lowercase:true,trim:true},
 passwordHash:{type:String,required:true},
 role:{type:String,enum:['citizen','department_staff','government_admin','super_admin'],default:'citizen'},
 department:{type:String,default:null}
},{timestamps:true});
export default mongoose.model('User',userSchema);
