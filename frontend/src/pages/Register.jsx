import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { HiEye, HiEyeOff } from 'react-icons/hi'
import { useAuth } from '../contexts/AuthContext'
import toast from 'react-hot-toast'

const Register = () => {
  const [showPassword, setShowPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const { register: registerUser } = useAuth()
  const navigate = useNavigate()

  const {
    register,
    handleSubmit,
    formState: { errors },
    watch,
  } = useForm()

  const password = watch('password')

  const onSubmit = async (data) => {
    setIsLoading(true)
    try {
      const result = await registerUser(data.name, data.email, data.password)
      if (result.success) {
        toast.success('Registration successful!')
        navigate('/dashboard')
      } else {
        toast.error(result.error)
      }
    } catch (error) {
      toast.error('An error occurred during registration')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-black relative overflow-hidden">
      {/* Background with subtle noise texture */}
      <div className="absolute inset-0 bg-black opacity-90"></div>
      <div className="absolute inset-0" style={{
        backgroundImage: `radial-gradient(circle at 25% 25%, rgba(255, 255, 255, 0.02) 0%, transparent 50%),
                         radial-gradient(circle at 75% 75%, rgba(255, 255, 255, 0.02) 0%, transparent 50%)`
      }}></div>

      {/* Central Container */}
      <div className="relative z-10 flex items-center justify-center">
        
        {/* Organic Neon Ring - Outer Yellow-Green */}
        <div className="absolute w-[500px] h-[500px] opacity-80"
             style={{
               background: `conic-gradient(from 0deg, 
                 transparent 0deg, 
                 #9acd32 30deg, 
                 #adff2f 60deg, 
                 transparent 90deg, 
                 #32cd32 120deg, 
                 transparent 150deg, 
                 #7fff00 180deg, 
                 transparent 210deg, 
                 #32cd32 240deg, 
                 transparent 270deg, 
                 #9acd32 300deg, 
                 transparent 330deg)`,
               borderRadius: '50% 45% 55% 40% / 40% 50% 50% 60%',
               filter: 'blur(3px)',
               transform: 'rotate(-15deg)'
             }}>
        </div>

        {/* Organic Neon Ring - Middle Lime Green */}
        <div className="absolute w-[450px] h-[450px] opacity-70"
             style={{
               background: `conic-gradient(from 120deg, 
                 transparent 0deg, 
                 #32cd32 30deg, 
                 #00ff00 60deg, 
                 transparent 90deg, 
                 #7fff00 120deg, 
                 transparent 150deg, 
                 #adff2f 180deg, 
                 transparent 210deg, 
                 #32cd32 240deg, 
                 transparent 270deg, 
                 #00ff00 300deg, 
                 transparent 330deg)`,
               borderRadius: '45% 55% 40% 60% / 50% 40% 60% 50%',
               filter: 'blur(2px)',
               transform: 'rotate(25deg)'
             }}>
        </div>

        {/* Organic Neon Ring - Inner Red-Pink */}
        <div className="absolute w-[400px] h-[400px] opacity-90"
             style={{
               background: `conic-gradient(from 240deg, 
                 transparent 0deg, 
                 #ff6b6b 30deg, 
                 #ff8a80 60deg, 
                 transparent 90deg, 
                 #ff4757 120deg, 
                 transparent 150deg, 
                 #ff6b6b 180deg, 
                 transparent 210deg, 
                 #ff8a80 240deg, 
                 transparent 270deg, 
                 #ff4757 300deg, 
                 transparent 330deg)`,
               borderRadius: '50% 40% 60% 50% / 45% 55% 45% 55%',
               filter: 'blur(1px)',
               transform: 'rotate(-5deg)'
             }}>
        </div>

        {/* Circular Form Container */}
        <div className="relative w-[350px] h-[500px] bg-black/60 backdrop-blur-sm rounded-full border border-white/20 flex flex-col items-center justify-center p-8"
             style={{
               borderRadius: '50% 45% 55% 40% / 40% 50% 50% 60%'
             }}>
          
          {/* Register Form */}
          <div className="w-full max-w-xs space-y-4">
            {/* Title */}
            <div className="text-center">
              <h1 className="text-3xl font-bold text-white mb-4">Signup</h1>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              {/* Name Field */}
              <div>
                <input
                  type="text"
                  placeholder="Full Name"
                  className="w-full px-4 py-3 bg-black/40 border border-white/30 rounded-xl text-white placeholder-gray-300 focus:outline-none focus:border-white/50 focus:ring-1 focus:ring-white/30 transition-all duration-300"
                  {...register('name', {
                    required: 'Name is required',
                    minLength: {
                      value: 2,
                      message: 'Name must be at least 2 characters',
                    },
                    maxLength: {
                      value: 50,
                      message: 'Name must be less than 50 characters',
                    },
                  })}
                />
                {errors.name && (
                  <p className="mt-1 text-sm text-red-400">{errors.name.message}</p>
                )}
              </div>

              {/* Email Field */}
              <div>
                <input
                  type="email"
                  placeholder="Email Address"
                  className="w-full px-4 py-3 bg-black/40 border border-white/30 rounded-xl text-white placeholder-gray-300 focus:outline-none focus:border-white/50 focus:ring-1 focus:ring-white/30 transition-all duration-300"
                  {...register('email', {
                    required: 'Email is required',
                    pattern: {
                      value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
                      message: 'Invalid email address',
                    },
                  })}
                />
                {errors.email && (
                  <p className="mt-1 text-sm text-red-400">{errors.email.message}</p>
                )}
              </div>

              {/* Password Field */}
              <div>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Password"
                    className="w-full px-4 py-3 bg-black/40 border border-white/30 rounded-xl text-white placeholder-gray-300 focus:outline-none focus:border-white/50 focus:ring-1 focus:ring-white/30 transition-all duration-300 pr-12"
                    {...register('password', {
                      required: 'Password is required',
                      minLength: {
                        value: 6,
                        message: 'Password must be at least 6 characters',
                      },
                    })}
                  />
                  <button
                    type="button"
                    className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-300 hover:text-white transition-colors"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? (
                      <HiEyeOff className="h-5 w-5" />
                    ) : (
                      <HiEye className="h-5 w-5" />
                    )}
                  </button>
                </div>
                {errors.password && (
                  <p className="mt-1 text-sm text-red-400">{errors.password.message}</p>
                )}
              </div>

              {/* Confirm Password Field */}
              <div>
                <input
                  type="password"
                  placeholder="Confirm Password"
                  className="w-full px-4 py-3 bg-black/40 border border-white/30 rounded-xl text-white placeholder-gray-300 focus:outline-none focus:border-white/50 focus:ring-1 focus:ring-white/30 transition-all duration-300"
                  {...register('confirmPassword', {
                    required: 'Please confirm your password',
                    validate: (value) =>
                      value === password || 'Passwords do not match',
                  })}
                />
                {errors.confirmPassword && (
                  <p className="mt-1 text-sm text-red-400">{errors.confirmPassword.message}</p>
                )}
              </div>

              {/* Create Account Button */}
              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3 px-6 rounded-xl text-white font-medium transition-all duration-300 transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed"
                style={{
                  background: 'linear-gradient(90deg, #ff6b6b 0%, #ffa726 100%)',
                  boxShadow: '0 4px 15px rgba(255, 107, 107, 0.3)'
                }}
              >
                {isLoading ? (
                  <div className="flex items-center justify-center">
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
                    Creating account...
                  </div>
                ) : (
                  'Create account'
                )}
              </button>
            </form>

            {/* Links */}
            <div className="text-center">
              <Link
                to="/login"
                className="text-gray-300 hover:text-white transition-colors text-sm"
              >
                Already have an account? Sign in
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Register 