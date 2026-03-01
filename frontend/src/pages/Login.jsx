import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { HiEye, HiEyeOff } from 'react-icons/hi'
import { useAuth } from '../contexts/AuthContext'
import toast from 'react-hot-toast'

const Login = () => {
  const [showPassword, setShowPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const { login } = useAuth()
  const navigate = useNavigate()

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm()

  const onSubmit = async (data) => {
    setIsLoading(true)
    try {
      const result = await login(data.email, data.password)
      if (result.success) {
        toast.success('Login successful!')
        navigate('/dashboard')
      } else {
        toast.error(result.error)
      }
    } catch (error) {
      toast.error('An error occurred during login')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-black relative overflow-hidden">
      {/* Background with subtle noise */}
      <div className="absolute inset-0 bg-black"></div>
      <div className="absolute inset-0 opacity-5" style={{
        backgroundImage: `radial-gradient(circle at 20% 50%, rgba(255, 255, 255, 0.1) 0%, transparent 50%),
                         radial-gradient(circle at 80% 20%, rgba(255, 255, 255, 0.1) 0%, transparent 50%)`
      }}></div>

      {/* Central Container */}
      <div className="relative z-10 flex items-center justify-center">
        
        {/* Organic Neon Ring - Outer Glow */}
        <div className="absolute w-[700px] h-[700px] opacity-70"
             style={{
               background: `radial-gradient(circle, 
                 rgba(255, 255, 0, 0.4) 0%, 
                 rgba(0, 255, 0, 0.3) 30%, 
                 rgba(255, 107, 107, 0.4) 60%, 
                 transparent 80%)`,
               borderRadius: '70% 30% 30% 70% / 60% 40% 60% 40%',
               filter: 'blur(25px)',
               transform: 'rotate(-5deg)'
             }}>
        </div>

        {/* Organic Neon Ring - Middle Layer */}
        <div className="absolute w-[600px] h-[600px] opacity-90"
             style={{
               background: `conic-gradient(from 0deg, 
                 transparent 0deg, 
                 rgba(255, 255, 0, 0.9) 90deg, 
                 rgba(0, 255, 0, 0.9) 180deg, 
                 transparent 270deg)`,
               borderRadius: '60% 40% 40% 60% / 40% 60% 40% 60%',
               filter: 'blur(12px)',
               transform: 'rotate(10deg)'
             }}>
        </div>

        {/* Organic Neon Ring - Inner Layer */}
        <div className="absolute w-[500px] h-[500px] opacity-95"
             style={{
               background: `conic-gradient(from 180deg, 
                 transparent 0deg, 
                 rgba(255, 255, 0, 1) 90deg, 
                 rgba(0, 255, 0, 1) 180deg, 
                 transparent 270deg)`,
               borderRadius: '50% 50% 50% 50% / 50% 50% 50% 50%',
               filter: 'blur(6px)',
               transform: 'rotate(-15deg)'
             }}>
        </div>

        {/* Glassmorphic Form Container */}
        <div className="relative w-[450px] h-[400px] bg-white/10 backdrop-blur-md rounded-3xl border border-white/30 flex flex-col items-center justify-center p-8 shadow-2xl"
             style={{
               boxShadow: '0 25px 50px rgba(0, 0, 0, 0.5), inset 0 1px 0 rgba(255, 255, 255, 0.1)'
             }}>
          
          {/* Login Form */}
          <div className="w-full max-w-sm space-y-6">
            {/* Title */}
            <div className="text-center">
              <h1 className="text-3xl font-bold text-white mb-6" style={{
                textShadow: '0 0 10px rgba(0, 255, 0, 0.5)'
              }}>Login</h1>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
              {/* Email Field */}
              <div>
                <input
                  type="email"
                  placeholder="CodeHim"
                  className="w-full px-4 py-3 bg-black/30 border border-white/40 rounded-xl text-white placeholder-gray-300 focus:outline-none focus:border-white/60 focus:ring-2 focus:ring-white/20 transition-all duration-300"
                  style={{
                    boxShadow: 'inset 0 2px 4px rgba(0, 0, 0, 0.3)'
                  }}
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
                    className="w-full px-4 py-3 bg-black/30 border border-white/40 rounded-xl text-white placeholder-gray-300 focus:outline-none focus:border-white/60 focus:ring-2 focus:ring-white/20 transition-all duration-300 pr-12"
                    style={{
                      boxShadow: 'inset 0 2px 4px rgba(0, 0, 0, 0.3)'
                    }}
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

              {/* Sign In Button */}
              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3 px-6 rounded-xl text-white font-medium transition-all duration-300 transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed"
                style={{
                  background: 'linear-gradient(90deg, #ff6b6b 0%, #ffa726 100%)',
                  boxShadow: '0 8px 25px rgba(255, 107, 107, 0.4), inset 0 1px 0 rgba(255, 255, 255, 0.2)'
                }}
              >
                {isLoading ? (
                  <div className="flex items-center justify-center">
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
                    Signing in...
                  </div>
                ) : (
                  'Sign in'
                )}
              </button>
            </form>

            {/* Links */}
            <div className="flex justify-between text-sm">
              <Link
                to="/forgot-password"
                className="text-white hover:text-gray-300 transition-colors"
              >
                Forget Password
              </Link>
              <Link
                to="/register"
                className="text-white hover:text-gray-300 transition-colors"
              >
                Signup
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Login 