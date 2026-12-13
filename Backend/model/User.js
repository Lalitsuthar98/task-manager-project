import mongoose from "mongoose";

const UserSchema = new mongoose.Schema({
    name:{
        type:String,
        required:[true,"Name is required"],
        minlength:3,
        maxlength:20,
        trim:true
    },

    email:{
        type:String,
        required:[true,"Email is required"],
        unique:true,
        lowercase:true,
        trim:true
    },
    password:{
            type:String,
            required:true,
            minlength:[8,"Password must atleast 8 charecters long"],
            maxlength:[64,"Password cannot exist 64 charectors"],
            select:false
        }
},{
    timestamps:true
})

const User = mongoose.model("User",UserSchema);

export default User;
