const userModel = require("../Models/User-Model");
const {validationResult} = require("express-validator");
const userService = require("../Services/user.service");
const EmailSender = require("../utlis/EmailSender");
const emailTemplate = require("../Email_Template/Emails");
const {userFinder} = require("../utlis/UserFinder");
const {cleanUser} = require("../utlis/cleanUser");
const adminModel = require("../Models/Admin-Model");

module.exports.registerUser = async (req, res) => {
  try{
    const errors = validationResult(req);
    if(!errors.isEmpty()){
      console.log('Validation errors on register:', errors.array());
      return res.status(400).json({errors: errors.array()});
    }
    const {name, email, password} = req.body;
    const userExists = await userFinder({
      key: "email",
      query: email,
    });
    if(userExists){
        return res.status(400).json("User Already Exists");
    }
    const admin = await adminModel.findOne();
    const delayTime = admin ? admin.delayTimer : 60;
    const hashedPassword = await userModel.hashPassword(password);
    const user = await userService.createUser({
      name: name,
      email: email,
      password: hashedPassword,
      verified: true,
      delayTime: delayTime,
    });
    await user.save();
    delete user._doc.password;
    res.status(201).json({user});
  }catch(err){
    console.error(err);
    return res.status(500).json({message: "Something went wrong"});
  }
}

module.exports.loginUser = async (req, res) => {
   const errors = validationResult(req);
   if (!errors.isEmpty()) {
     return res.status(400).json({ errors: errors.array() });
   }
   try {
    console.log('Login attempt for:', req.body.email);
     const user = await userFinder({
       key: "email",
       query: req.body.email,
       includePassword: true
     });
    console.log('User found:', !!user, 'passwordPresent:', !!(user && user.password));
     if (!user)
       return res.status(401).json({ error: "Invalid email or password" });
     const isMatch = await user.ComparePassword(req.body.password);
    console.log('Password match:', isMatch ? 'yes' : 'no');
     if (!isMatch)
       return res.status(401).json({ error: "Invalid email or password" });

    const token = user.GenerateToken();
    const cleanedUser = cleanUser(user);
    res.status(200).json({ token, user: cleanedUser });
   } catch (error) {
     console.log(error);
     return res.status(500).json({ error: error.message });
   }
};

module.exports.uploadProfilePic = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: "Please upload a file" });
    }

    const User = req.user;

    const user = await userFinder({
      key: "email",
      query: User.email,
      includePopulate: true
    })

    if (!user) return res.status(404).json({ message: "User not found" });

    user.profilepic = req.file.buffer.toString("base64");
    user.pictype = req.file.mimetype;
    await user.save();
    const cleanedUser = cleanUser(user);
    return res.status(200).json({ cleanedUser });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: "Something went wrong" });
  }
};

module.exports.GetProfile = async ( req,res ) => {
  return res.status(200).json({ user: req.user });
};

// OTP verification routes removed: otp-verify and resendOtp

module.exports.alldets = async (req,res) => {
  try{
    const {
      number,
      emargencyNumber,
      dob,
      weight,
      height,
      address,
      gender,
      bloodGroup,
    } = req.body;
    const user = req.user;
    const validUser = await userFinder({
      key:"_id",
      query: user._id,
      includePopulate:true
    })
    if(!validUser) return res.status(404).json("Unauthorized Access!");
    validUser.number = number;
    validUser.emergencycontact = emargencyNumber;
    validUser.dob = dob;
    validUser.dateOfBirth = dob;
    validUser.gender = gender;
    validUser.weight = weight;
    validUser.height = height;
    validUser.address = address;
    validUser.bloodgroup = bloodGroup;
    await validUser.save();
    return res.status(200).json(validUser);
  }catch(err){
    console.log(err);
  }
}

module.exports.forgetPassword = async (req,res) => {
  try{
    const {email} = req.body;
    const user = await userFinder({key:"email", query: email});
    if(!user) return res.status(404).json({ msg: "User not found" });
    const OTP = Math.floor(1000 + Math.random() * 9000);
    const forgeteOtpExpiry = new Date(Date.now() + 2 * 60 * 60 * 1000);
    user.forgeterOtp = OTP;
    user.forgeterOtpExpiry = forgeteOtpExpiry;
    await user.save();
    await EmailSender.sendEmail({
      email: user.email,
      sub: "🔢Forget Password OTP🔢",
      mess: emailTemplate.ForgetPassword({ name: user.name, otp: OTP }),
    });
  }catch(err){
    console.log(err);
  }
};

module.exports.updatePassword = async (req,res) => {
  try{
    const {email, otp, password} = req.body;
    const user = await userFinder({
      key: "email",
      query: email,
      includePassword : true,
    });
    const isMatch = await user.ComparePassword(password);
    if(isMatch) return res.status(409).json({ msg: "Same password" });
    if(user.forgeterOtp == otp && user.forgeterOtpExpiry > new Date(Date.now())){
      const hashPassword = await userModel.hashPassword(password);
      user.password = hashPassword;
      user.forgeterOtp = null;
      user.forgeterOtpExpiry = null;
      await user.save();
      res.status(200).json({ msg: "Password updated" });
    } else {
      res.status(401).json({ msg: "Invalid OTP or expired" });
    }
  } catch (err) {
    console.log(err);
  }
};

module.exports.ContactUs = async (req,res)=>{
  try{
    const { name, email, message } = req.body;
    await EmailSender.sendBackMail({
           email: email,
           sub: "User Contact",
           mess: `${name}, Email is ${email} ,send a Message: <br> ${message}`,
         });
         res.status(200).json("ok");
  }catch(err){
    console.log(err);
  }
};
;
