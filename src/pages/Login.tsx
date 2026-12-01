import { useAuth } from '../auth/AuthProvider'

import { Box, Paper, Typography, Button, Avatar } from '@mui/material'

import logo from '../assets/logo.png'

function LoginPage () {
  const { login } = useAuth()

  return (
    <Box
      sx={{
        minHeight: '100vh',
        width: '100%',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#ffffff',
        padding: 2,
        boxSizing: 'border-box'
      }}
    >
      <Paper
        elevation={5}
        sx={{
          width: '100%',
          maxWidth: '500px',
          borderRadius: '16px',
          py:"20px",
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          boxSizing: 'border-box',
          boxShadow: '0px 5px 14px rgba(0,0,0,0.30)'
        }}
      >
        <Box
          component='img'
          src={logo}
          alt='BridgeLabz Logo'
          sx={{
            width: '110px',
            height: '65px',
            objectFit: 'contain'
          }}
        />

        <Typography
          variant='h3'
          sx={{
            fontWeight: 700,
            color: '#4055b5',
            fontSize: '30px',
            letterSpacing: '1px',
            marginTop: '12px'
          }}
        >
          Welcome To SupportIQ
        </Typography>

        <Button
          onClick={login}
          disableRipple
          sx={{
            fontSize: '16px',
            fontWeight: '600',
            color: '#ffffff',
            marginTop: '20px',
            backgroundColor: '#1976d2',
            textTransform: 'none',
            borderRadius: '7px',
            padding: '12px 20px',
            boxShadow: '0px 3px 5px rgba(0,0,0,0.30)',
            '&:hover': {
              backgroundColor: '#1565c0'
            }
          }}
        >
          Login
        </Button>
      </Paper>
    </Box>
  )
}

export default LoginPage
