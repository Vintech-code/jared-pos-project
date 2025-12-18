import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Button from '../components/ui/Button';
import logo from '../assets/images/background/jared.jpg';
import API from '../api';
import axios from 'axios';

import illustration from '../assets/images/background/illustration.svg';

const Login: React.FC = () => {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [inputError, setInputError] = useState<{ username?: string; password?: string }>({});
    const navigate = useNavigate();

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();

        let errors: { username?: string; password?: string } = {};
        if (!username) errors.username = 'Username is required';
        if (!password) errors.password = 'Password is required';

        setInputError(errors);

        if (Object.keys(errors).length === 0) {
            setIsLoading(true);
            try {
                const response = await API.post('/login', {
                    username,
                    password,
                });

                const { token } = response.data;
                localStorage.setItem('authToken', token);
                setError('');
                navigate('/dashboard');
            } catch (err: unknown) {
                if (axios.isAxiosError(err)) {
                    if (err.code === 'ECONNABORTED') {
                        setError('Request timed out. Please try again.');
                    } else if (err.response?.status === 401) {
                        setError('Invalid username or password');
                    } else {
                        setError('Unable to reach the server. Please try again.');
                    }
                } else {
                    setError('Something went wrong. Please try again.');
                }
            } finally {
                setIsLoading(false);
            }
        }
    };

    return (
        <div className="flex min-h-screen w-full font-sans">
            
            {/* LEFT SIDE: Illustration & Branding */}
            <div className="hidden md:flex w-1/2 bg-red-50 flex-col items-center justify-center p-12 relative">
                <div className="w-full max-w-md mb-8">
                    <img 
                        src={illustration} 
                        alt="Exam Mastery Hub Illustration" 
                        className="w-full h-auto object-contain" 
                    />
                </div>
                
                <div className="text-center z-10">
                    <h2 className="text-3xl font-bold text-gray-800 mb-3">Jared Construction Supplies</h2>
                    <p className="text-gray-500 max-w-sm mx-auto">
                        Building Your Dreams with Quality and Reliability
                    </p>
                    <div className="flex gap-2 justify-center mt-6">
                        <div className="w-2 h-2 rounded-full bg-red-200"></div>
                        <div className="w-2 h-2 rounded-full bg-red-200"></div>
                        <div className="w-6 h-2 rounded-full bg-red-500"></div>
                        <div className="w-2 h-2 rounded-full bg-red-200"></div>
                    </div>
                </div>
            </div>

            {/* RIGHT SIDE: Login Form */}
            <div className="w-full md:w-1/2 bg-white flex items-center justify-center p-8 md:p-12">
                <div className="w-full max-w-md space-y-8">
                    
                    {/* Header */}
                    <div className="text-center mb-10">
                        <div className="flex justify-center mb-4">
                            <img src={logo} alt="Jared Logo" className="w-20 h-20 rounded-full object-cover shadow-md" />
                        </div>
                        <h1 className="font-serif text-4xl font-bold text-gray-800 tracking-wide flex items-center justify-center gap-1">
                            <span>J</span>
                            <span>A</span>
                            <span>RED</span>
                            
                            <span className="text-primaryMid ml-2 font-semibold">BUILD</span>
                        </h1>
                    </div>

                    {error && <div className="p-3 bg-red-50 text-red-500 rounded-md text-sm text-center">{error}</div>}

                    <form onSubmit={handleLogin} className="space-y-6">
                        <div>
                            <label className="block text-gray-600 text-sm font-medium mb-2">Username or email</label>
                            <input 
                                type="text" 
                                value={username}
                                onChange={(e) => setUsername(e.target.value)}
                                placeholder="Enter your username" 
                                className="login-input w-full px-4 py-3 text-gray-700 border-2 border-gray-300 rounded-lg transition-all duration-200 placeholder-gray-400 focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-300"
                                disabled={isLoading}
                            />
                            {inputError.username && <p className="text-red-500 text-xs mt-2">{inputError.username}</p>}
                        </div>

                        <div>
                            <label className="block text-gray-600 text-sm font-medium mb-2">Password</label>
                            <input 
                                type="password" 
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                placeholder="Enter your password" 
                                className="login-input w-full px-4 py-3 text-gray-700 border-2 border-gray-300 rounded-lg transition-all duration-200 placeholder-gray-400 focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-300"
                                disabled={isLoading}
                            />
                             <div className="flex justify-between items-center mt-2">
                                {inputError.password ? <p className="text-red-500 text-xs">{inputError.password}</p> : <div></div>}
                                <a href="#" className="text-sm text-red-500 hover:text-red-700 hover:underline font-medium transition-colors">Forgot password?</a>
                            </div>
                        </div>

                        <Button 
                            type="submit"
                            variant="warning"
                            className="w-full py-3"
                            isLoading={isLoading}
                        >
                            {isLoading ? 'Logging in...' : 'Log in'}
                        </Button>
                    </form>
                </div>
            </div>
        </div>
    );
};

export default Login;