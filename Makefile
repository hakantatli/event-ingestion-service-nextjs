.PHONY: up down build run load-test load-test-bulk

up:
	docker-compose up -d --build

down:
	docker-compose down

build:
	docker-compose build

run:
	npm run dev

load-test:
	go run ../scripts/loadtest.go -mode=single -url=http://localhost:3000

load-test-bulk:
	go run ../scripts/loadtest.go -mode=bulk -url=http://localhost:3000
