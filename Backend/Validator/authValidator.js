import * as z from "zod"

export const SignupSchema = z.object({
    name:z.string()
          .trim()
          .min(3,"Name must be at least 3 charector")
          .max(20,"Name cannot exceed 20 charector"),
    email:z.string({required_error:"Name is required"})
          .trim()
          .email("Invalid email format")
          .toLowerCase(),
    password:z.string({required_error:"password is required"})
            .min(8,"password must be at least 8 charector")
            .max(64,"Password cannot execced 64 charector")
            .regex(/[A-Z]/,"Password must have one capital leeter")
            .regex(/[a-z]/,"password must have one small letter")
            .regex(/[0-9]/,"password must have one number")
            .regex(/[!`@#$%^&*(),.\-+=<>{}:;'?]/,"password must have one special charector")
});


export const loginSchema = z.object({
    email:z.string({required_error:"Email is required"})
    .trim()
    .email("Invalid email format")
    .toLowerCase(),

    password:
        z.string({required_error:"password is required"})
            .min(8,"password must be at least 8 charector")
            .max(64,"Password cannot execced 64 charector")
            .regex(/[A-Z]/,"Password must have one capital leeter")
            .regex(/[a-z]/,"password must have one small letter")
            .regex(/[0-9]/,"password must have one number")
            .regex(/[!`@#$%^&*(),.\-+=<>{}:;'?]/,"password must have one special charector")
    
})