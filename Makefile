.PHONY: build test demo grafico serve assets check clean

build:
	./bin/ara769 --version

test:
	node --test tests/*.test.ts

demo:
	./bin/ara769 demo

grafico:
	./bin/ara769 grafico > assets/grafico.svg

serve:
	./bin/ara769 serve

assets:
	python3 tools/make_assets.py

check: test
	./bin/ara769 grafico > /tmp/ara769-grafico-check.svg
	diff assets/grafico.svg /tmp/ara769-grafico-check.svg
	./bin/ara769 demo > /dev/null
	./bin/ara769 simular exemplo/ambientes.json > /dev/null

clean:
	rm -rf node_modules dist
