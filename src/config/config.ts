import Joi from "joi";
import { AppError } from "../util/error";
import codes from "../util/statusCode";


const envSchema = Joi.object({
  PORT: Joi.number().required(),
  JWT_SECRET: Joi.string().required(),
  JWT_EXPIRES_IN: Joi.string().required(),
  EMAIL_HOST: Joi.string().required(),
  EMAIL_PORT: Joi.number().required(),
  EMAIL_USER: Joi.string().required(),
  EMAIL_PASS: Joi.string().required(),
  NODE_ENV: Joi.string().valid("development", "production", "test"),
  CLOUDINARY_CLOUD_NAME: Joi.string().required(),
  CLOUDINARY_API_KEY: Joi.string().required(),
  CLOUDINARY_API_SECRET: Joi.string().required(),
}).unknown();

const { error, value: envVariables } = envSchema.validate(process.env, {
  abortEarly: false,
  stripUnknown: true,
});

if (error) {
  console.error("Config validation error(s):");
  error.details.forEach((detail) => console.error(`- ${detail.message}`));
  throw new AppError(codes.badRequest, "Environment variables validation failed.");
}

const config = {
  port: envVariables.PORT,
  jwtSecret: envVariables.JWT_SECRET,
  jwtExpires: envVariables.JWT_EXPIRES_IN,
  emailHost: envVariables.EMAIL_HOST,
  emailPort: envVariables.EMAIL_PORT,
  emailUser: envVariables.EMAIL_USER, 
  emailPass: envVariables.EMAIL_PASS,
  nodeEnv: envVariables.NODE_ENV,
  cloudName: envVariables.CLOUDINARY_CLOUD_NAME,
  apiKey: envVariables.CLOUDINARY_API_KEY,
  apiSecret: envVariables.CLOUDINARY_API_SECRET,
};

export default config;

