import jwt from "jsonwebtoken";

const generateToken = (userId, sessionVersion = 0) => {
  return jwt.sign(
    { id: userId, sessionVersion },
    process.env.JWT_SECRET,
    {
      expiresIn: process.env.JWT_EXPIRE || "1d",
    }
  );
};

export default generateToken;