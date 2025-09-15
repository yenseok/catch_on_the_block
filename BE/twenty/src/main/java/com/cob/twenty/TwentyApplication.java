package com.cob.twenty;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.builder.SpringApplicationBuilder;

import com.cob.twenty.config.DotenvApplicationInitializer;

@SpringBootApplication
public class TwentyApplication {

	public static void main(String[] args) {
		new SpringApplicationBuilder(TwentyApplication.class)
			.initializers(new DotenvApplicationInitializer())
			.run(args);
	}

}
