import React, { useState, useEffect } from 'react';
import { loggerService } from '../services/loggerService';
import { authService } from '../services/authService';
import { User, LogEntry } from '../types';

export const AdminDashboard: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'overview' | 'users' | 'logs'>('overview');
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);

  useEffect(() => {
    // Load initial data
    setLogs(loggerService.getLogs());
    authService.getAllUsers().then(setUsers);
  }, []);

  const filteredLogs = selectedUser 
    ? logs.filter(l => l.userId === selectedUser.id)
    : logs;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="mb-8 flex flex-col md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-3xl font-serif font-bold text-stone-900">Admin Dashboard</h1>
            <p className="text-stone-500 mt-2">Manage users and monitor system security.</p>
          </div>
          <div className="mt-4 md:mt-0">
             <div className="inline-flex rounded-md shadow-sm" role="group">
                <button
                    onClick={() => setActiveTab('overview')}
                    className={`px-4 py-2 text-sm font-medium border border-stone-200 rounded-l-lg ${activeTab === 'overview' ? 'bg-stone-900 text-white' : 'bg-white text-stone-700 hover:bg-stone-50'}`}
                >
                    Overview
                </button>
                <button
                    onClick={() => setActiveTab('users')}
                    className={`px-4 py-2 text-sm font-medium border-t border-b border-r border-stone-200 ${activeTab === 'users' ? 'bg-stone-900 text-white' : 'bg-white text-stone-700 hover:bg-stone-50'}`}
                >
                    Users
                </button>
                <button
                    onClick={() => {
                        setActiveTab('logs');
                        setSelectedUser(null);
                    }}
                    className={`px-4 py-2 text-sm font-medium border-t border-b border-r border-stone-200 rounded-r-lg ${activeTab === 'logs' ? 'bg-stone-900 text-white' : 'bg-white text-stone-700 hover:bg-stone-50'}`}
                >
                    System Logs
                </button>
             </div>
          </div>
      </div>

      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
            <div className="bg-white p-6 rounded-lg shadow-sm border border-stone-200">
                <h3 className="text-xs font-bold text-stone-400 uppercase tracking-wider">Total Users</h3>
                <p className="text-3xl font-serif font-bold text-stone-900 mt-2">{users.length}</p>
            </div>
            <div className="bg-white p-6 rounded-lg shadow-sm border border-stone-200">
                <h3 className="text-xs font-bold text-stone-400 uppercase tracking-wider">Total Activities</h3>
                <p className="text-3xl font-serif font-bold text-stone-900 mt-2">{logs.length}</p>
            </div>
            <div className="bg-white p-6 rounded-lg shadow-sm border border-stone-200">
                <h3 className="text-xs font-bold text-stone-400 uppercase tracking-wider">Security Alerts</h3>
                <p className="text-3xl font-serif font-bold text-red-600 mt-2">
                    {logs.filter(l => l.action === 'LOGIN_FAILED').length}
                </p>
            </div>
            <div className="bg-white p-6 rounded-lg shadow-sm border border-stone-200">
                <h3 className="text-xs font-bold text-stone-400 uppercase tracking-wider">Purchases</h3>
                <p className="text-3xl font-serif font-bold text-green-600 mt-2">
                    {logs.filter(l => l.action === 'PURCHASE').length}
                </p>
            </div>
        </div>
      )}

      {activeTab === 'users' && (
          <div className="bg-white rounded-lg shadow-sm border border-stone-200 overflow-hidden">
             <div className="px-6 py-4 border-b border-stone-200 bg-stone-50 flex justify-between items-center">
                 <h3 className="text-lg font-medium text-stone-900">Registered Users</h3>
             </div>
             <ul className="divide-y divide-stone-200">
                 {users.map(user => (
                     <li key={user.id} className="px-6 py-4 hover:bg-stone-50 flex items-center justify-between">
                         <div className="flex items-center">
                             <div className="h-10 w-10 rounded-full bg-stone-200 flex items-center justify-center text-stone-600 font-bold border border-stone-300">
                                 {user.name.charAt(0).toUpperCase()}
                             </div>
                             <div className="ml-4">
                                 <p className="text-sm font-medium text-stone-900">{user.name}</p>
                                 <p className="text-sm text-stone-500">{user.email}</p>
                             </div>
                         </div>
                         <div className="flex items-center space-x-4">
                             <span className={`inline-flex items-center rounded-md px-2 py-1 text-xs font-medium ring-1 ring-inset ${user.role === 'admin' ? 'bg-purple-50 text-purple-700 ring-purple-700/10' : 'bg-blue-50 text-blue-700 ring-blue-700/10'} uppercase`}>
                                 {user.role}
                             </span>
                             {user.mfaEnabled && (
                                 <span className="inline-flex items-center rounded-md bg-green-50 px-2 py-1 text-xs font-medium text-green-700 ring-1 ring-inset ring-green-600/20">
                                     MFA ON
                                 </span>
                             )}
                             <button 
                                onClick={() => {
                                    setSelectedUser(user);
                                    setActiveTab('logs');
                                }}
                                className="text-sm font-medium text-gold-600 hover:text-gold-500"
                             >
                                 View Logs &rarr;
                             </button>
                         </div>
                     </li>
                 ))}
             </ul>
          </div>
      )}

      {activeTab === 'logs' && (
        <div className="bg-white rounded-lg shadow-sm border border-stone-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-stone-200 bg-stone-50 flex items-center justify-between">
                <h3 className="text-lg font-medium text-stone-900">
                    {selectedUser ? `Activity Logs: ${selectedUser.name}` : 'All System Logs'}
                </h3>
                {selectedUser && (
                    <button 
                        onClick={() => setSelectedUser(null)}
                        className="text-sm text-stone-500 hover:text-stone-800"
                    >
                        Clear Filter
                    </button>
                )}
            </div>
            <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-stone-200">
                    <thead className="bg-stone-50">
                        <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-stone-500 uppercase tracking-wider">Time</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-stone-500 uppercase tracking-wider">Action</th>
                        {!selectedUser && <th className="px-6 py-3 text-left text-xs font-medium text-stone-500 uppercase tracking-wider">User ID</th>}
                        <th className="px-6 py-3 text-left text-xs font-medium text-stone-500 uppercase tracking-wider">IP Address</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-stone-500 uppercase tracking-wider">Details</th>
                        </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-stone-200">
                        {filteredLogs.length === 0 ? (
                            <tr>
                                <td colSpan={5} className="px-6 py-8 text-center text-sm text-stone-500">
                                    No logs found.
                                </td>
                            </tr>
                        ) : (
                            filteredLogs.map((log) => (
                                <tr key={log.id} className="hover:bg-stone-50">
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-stone-500 font-mono">
                                        {new Date(log.timestamp).toLocaleString()}
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full 
                                            ${log.action === 'LOGIN_FAILED' ? 'bg-red-100 text-red-800' : 
                                            log.action === 'PURCHASE' ? 'bg-green-100 text-green-800' : 
                                            log.action === 'ADMIN_ACCESS' ? 'bg-purple-100 text-purple-800' :
                                            'bg-stone-100 text-stone-800'}`}>
                                            {log.action}
                                        </span>
                                    </td>
                                    {!selectedUser && (
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-stone-500 font-mono text-xs">
                                            {log.userId || 'Anonymous'}
                                        </td>
                                    )}
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-stone-500 font-mono text-xs">
                                        {log.ip}
                                    </td>
                                    <td className="px-6 py-4 text-sm text-stone-500 break-all">
                                        {log.details}
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>
        </div>
      )}
    </div>
  );
};
