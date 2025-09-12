import { useState, useEffect } from 'react';
import { Text, Box, useApp } from 'ink';

const App = () => {
	const { exit } = useApp();
	const [counter, setCounter] = useState(0);

	useEffect(() => {
		const timer = setInterval(() => {
			setCounter(previousCounter => previousCounter + 1);
		}, 100);

		return () => {
			clearInterval(timer);
		};
	}, []);

	// Auto exit after 5 seconds for demo purposes
	useEffect(() => {
		const autoExitTimer = setTimeout(() => {
			exit();
		}, 5000);

		return () => {
			clearTimeout(autoExitTimer);
		};
	}, [exit]);

	return (
		<Box flexDirection="column">
			<Text color="green">Welcome to Way to CLI!</Text>
			<Text> </Text>
			<Text>This is a CLI app built with React and Ink.</Text>
			<Text> </Text>
			<Text>Counter: {counter}</Text>
			<Text> </Text>
			<Text>Exiting in 5 seconds...</Text>
		</Box>
	);
};

export default App;