#!/bin/bash

# CLI Starter Template Initialization Script

# Default values
DEFAULT_PROJECT_NAME="my-cli-app"
DEFAULT_TARGET_DIR="."

# Function to show usage
show_usage() {
    echo "Usage: ./init.sh [OPTIONS]"
    echo "Initialize a new CLI project from the template."
    echo ""
    echo "Options:"
    echo "  -n, --name NAME     Project name (default: $DEFAULT_PROJECT_NAME)"
    echo "  -d, --dir DIR       Target directory (default: current directory)"
    echo "  -h, --help          Show this help message"
    echo ""
    echo "Examples:"
    echo "  ./init.sh                           # Use defaults"
    echo "  ./init.sh -n my-app                 # Set project name"
    echo "  ./init.sh -n my-app -d /path/to/dir # Set name and directory"
}

# Parse command line arguments
PROJECT_NAME="$DEFAULT_PROJECT_NAME"
TARGET_DIR="$DEFAULT_TARGET_DIR"

while [[ $# -gt 0 ]]; do
    case $1 in
        -n|--name)
            PROJECT_NAME="$2"
            shift 2
            ;;
        -d|--dir)
            TARGET_DIR="$2"
            shift 2
            ;;
        -h|--help)
            show_usage
            exit 0
            ;;
        *)
            echo "Unknown option: $1"
            show_usage
            exit 1
            ;;
    esac
done

# Function to resolve path (handles non-existing directories)
resolve_path() {
    local path="$1"
    
    # If path is absolute, return it as is
    if [[ "$path" == /* ]]; then
        echo "$path"
        return
    fi
    
    # If path is relative, resolve it based on current directory
    echo "$(pwd)/$path"
}

# Full path to the target directory
FULL_TARGET_DIR="$(resolve_path "$TARGET_DIR")"

# Show configuration and ask for confirmation
echo "CLI Starter Template Initialization"
echo "==================================="
echo "Project name: $PROJECT_NAME"
echo "Target directory: $FULL_TARGET_DIR"
echo ""

# Ask for user confirmation
read -p "Do you want to create the project with these settings? (y/N): " -n 1 -r
echo
if [[ ! $REPLY =~ ^[Yy]$ ]]; then
    echo "Project creation cancelled."
    exit 0
fi

# Create project directory
echo "Creating project directory: $FULL_TARGET_DIR"
mkdir -p "$FULL_TARGET_DIR"

# Check if directory was created successfully
if [ $? -ne 0 ]; then
    echo "Error: Failed to create directory $FULL_TARGET_DIR"
    exit 1
fi

# Copy template files
echo "Copying template files..."
cp -r src package.json tsconfig.json tsconfig.dev.json vitest.config.ts README.md "$FULL_TARGET_DIR"/

# Check if files were copied successfully
if [ $? -ne 0 ]; then
    echo "Error: Failed to copy template files"
    exit 1
fi

# Replace placeholder with project name
echo "Setting up project name..."
sed -i '' "s/{{projectName}}/$PROJECT_NAME/g" "$FULL_TARGET_DIR/package.json"

# Create dist directory
mkdir -p "$FULL_TARGET_DIR/dist"

echo ""
echo "Project $PROJECT_NAME has been created successfully at $FULL_TARGET_DIR!"
echo ""
echo "Next steps:"
echo "1. cd $FULL_TARGET_DIR"
echo "2. npm install"
echo "3. npm run dev"
echo "4. npm test"